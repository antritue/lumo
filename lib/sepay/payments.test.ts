import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderRow } from "./orders";
import { processTransfer } from "./payments";
import { PG_UNIQUE_VIOLATION } from "./types";

const mocks = vi.hoisted(() => ({
	bankConfig: {
		bankName: "VPB",
		mainAccountNumber: "0000000001",
		virtualAccount: null as string | null,
		accountHolder: "Preview",
	},
	trackServerEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/sepay/provider", () => ({
	getSepayBankConfig: () => mocks.bankConfig,
}));

vi.mock("@/lib/analytics-server", () => ({
	trackServerEvent: (...args: unknown[]) => mocks.trackServerEvent(...args),
}));

interface EventRow {
	source: "webhook" | "api";
	source_id: string;
	bank_reference: string | null;
	reference: string | null;
	amount_vnd: number;
	order_id: string | null;
	outcome: string;
	raw_payload: unknown;
}

function makePendingOrder(): OrderRow {
	return {
		id: "order-1",
		user_id: "user-1",
		reference: "LUMOA1B2C3",
		plan: "quarterly",
		amount_vnd: 300_000,
		status: "pending",
		created_at: "2026-12-12T00:00:00.000Z",
		paid_at: null,
		paid_transaction_source: null,
		paid_transaction_id: null,
		paid_bank_reference: null,
	};
}

function createFakeAdmin(
	order: OrderRow,
	options: { racePaid?: boolean } = {},
) {
	const state = {
		order,
		events: new Map<string, EventRow>(),
		lastEvent: null as EventRow | null,
		rpcCalls: [] as { name: string; args: Record<string, unknown> }[],
		options,
	};

	const admin = {
		from(table: string) {
			if (table === "orders") {
				return {
					select: () => ({
						eq: (column: "id" | "reference", value: string) => ({
							maybeSingle: async () => {
								const matches =
									column === "id"
										? state.order.id === value
										: state.order.reference === value;
								return { data: matches ? state.order : null, error: null };
							},
						}),
					}),
				};
			}

			if (table === "payment_events") {
				return {
					insert: (rows: EventRow[]) => ({
						select: () => ({
							single: async () => {
								const row = rows[0];
								const key = `${row.source}:${row.source_id}`;
								if (state.events.has(key)) {
									return {
										data: null,
										error: { code: PG_UNIQUE_VIOLATION },
									};
								}
								state.events.set(key, row);
								state.lastEvent = row;
								return { data: { outcome: row.outcome }, error: null };
							},
						}),
					}),
					select: () => ({
						eq: (_column: string, value: string) => ({
							eq: (_column2: string, value2: string) => ({
								single: async () => {
									const row = state.events.get(`${value}:${value2}`);
									return row
										? { data: { outcome: row.outcome }, error: null }
										: { data: null, error: { message: "not found" } };
								},
							}),
						}),
					}),
				};
			}

			throw new Error(`Unexpected table ${table}`);
		},
		async rpc(name: string, args: Record<string, unknown>) {
			state.rpcCalls.push({ name, args });

			if (state.order.id !== args.p_order_id) {
				return { data: { activated: false }, error: null };
			}

			if (state.order.status !== "pending" && state.options.racePaid !== true) {
				return { data: { activated: false }, error: null };
			}

			state.order = {
				...state.order,
				status: "paid",
				paid_at: "2026-12-12T01:00:00.000Z",
				paid_transaction_source:
					args.p_transaction_source as OrderRow["paid_transaction_source"],
				paid_transaction_id: args.p_transaction_id as string,
				paid_bank_reference: args.p_bank_reference as string | null,
			};

			return {
				data: {
					activated: !state.options.racePaid,
				},
				error: null,
			};
		},
	} as unknown as SupabaseClient;

	return { admin, state };
}

const transfer = (overrides: Record<string, unknown> = {}) => ({
	source: "webhook" as const,
	transactionId: "92704",
	reference: "LUMOA1B2C3",
	amountVnd: 300_000,
	bankReference: "FT2612345678",
	transferType: "in",
	accountNumber: "0000000001",
	subAccount: null,
	rawPayload: { id: 92704 },
	...overrides,
});

describe("processTransfer", () => {
	beforeEach(() => {
		mocks.bankConfig.virtualAccount = null;
		mocks.trackServerEvent.mockClear();
	});

	it("activates an exact pending payment once and records the verdict", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(admin, transfer());

		expect(outcome).toBe("paid");
		expect(state.rpcCalls).toHaveLength(1);
		expect(state.rpcCalls[0]).toEqual({
			name: "activate_paid_order",
			args: {
				p_order_id: "order-1",
				p_transaction_source: "webhook",
				p_transaction_id: "92704",
				p_bank_reference: "FT2612345678",
				p_months: 3,
			},
		});
		expect(state.lastEvent).toMatchObject({
			source: "webhook",
			source_id: "92704",
			order_id: "order-1",
			outcome: "paid",
		});
		expect(mocks.trackServerEvent).toHaveBeenCalledOnce();
		expect(mocks.trackServerEvent).toHaveBeenCalledWith({
			event: "checkout_completed",
			url: "/dashboard/settings",
			data: { plan: "quarterly", amount_vnd: 300_000 },
		});
	});

	it("matches a lowercase transfer code against the uppercase order reference", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(
			admin,
			transfer({ reference: "lumoa1b2c3" }),
		);

		expect(outcome).toBe("paid");
		expect(state.rpcCalls).toHaveLength(1);
		expect(state.lastEvent).toMatchObject({
			order_id: "order-1",
			outcome: "paid",
		});
	});

	it("does not activate a transfer with a different amount", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(
			admin,
			transfer({ amountVnd: 299_999 }),
		);

		expect(outcome).toBe("wrong_amount");
		expect(state.rpcCalls).toHaveLength(0);
		expect(state.order.status).toBe("pending");
		expect(state.lastEvent).toMatchObject({
			order_id: "order-1",
			outcome: "wrong_amount",
		});
	});

	it.each([
		{ name: "unknown code", overrides: { reference: "LUMOZZZZZZ" } },
		{ name: "empty code", overrides: { reference: null } },
		{ name: "wrong account", overrides: { accountNumber: "0000009999" } },
		{ name: "outgoing transfer", overrides: { transferType: "out" } },
	])(
		"records an unmatched event for $name without activating",
		async ({ overrides }) => {
			const { admin, state } = createFakeAdmin(makePendingOrder());

			const outcome = await processTransfer(admin, transfer(overrides));

			expect(outcome).toBe("unmatched");
			expect(state.rpcCalls).toHaveLength(0);
			expect(state.order.status).toBe("pending");
			expect(state.lastEvent).toMatchObject({
				order_id: null,
				outcome: "unmatched",
			});
		},
	);

	it("replays the stored verdict for a duplicate transaction id without a second effect", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder());
		const input = transfer();

		expect(await processTransfer(admin, input)).toBe("paid");
		expect(await processTransfer(admin, input)).toBe("paid");

		expect(state.rpcCalls).toHaveLength(1);
		expect(state.events.size).toBe(1);
		expect(mocks.trackServerEvent).toHaveBeenCalledOnce();
	});

	it("records a cancelled_order verdict for a payment on a cancelled order", async () => {
		const cancelled = { ...makePendingOrder(), status: "cancelled" as const };
		const { admin, state } = createFakeAdmin(cancelled);

		const outcome = await processTransfer(admin, transfer());

		expect(outcome).toBe("cancelled_order");
		expect(state.rpcCalls).toHaveLength(0);
		expect(state.order.status).toBe("cancelled");
		expect(state.lastEvent).toMatchObject({
			order_id: "order-1",
			outcome: "cancelled_order",
		});
	});

	it("holds a second different payment for manual review without extending again", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder());

		expect(await processTransfer(admin, transfer())).toBe("paid");
		expect(
			await processTransfer(
				admin,
				transfer({
					transactionId: "92705",
					bankReference: "FT2699999999",
				}),
			),
		).toBe("second_payment");

		expect(state.rpcCalls).toHaveLength(1);
		expect(state.lastEvent?.outcome).toBe("second_payment");
		expect(state.order.paid_transaction_id).toBe("92704");
	});

	it("accepts a transfer to the configured virtual account", async () => {
		mocks.bankConfig.virtualAccount = "AGBSPX0CJ83EY8";
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(
			admin,
			transfer({ subAccount: "AGBSPX0CJ83EY8" }),
		);

		expect(outcome).toBe("paid");
		expect(state.order.status).toBe("paid");
		expect(state.lastEvent).toMatchObject({
			order_id: "order-1",
			outcome: "paid",
		});
	});

	it("accepts a direct main-account transfer with no virtual account on the transfer", async () => {
		mocks.bankConfig.virtualAccount = "AGBSPX0CJ83EY8";
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(
			admin,
			transfer({ subAccount: null }),
		);

		expect(outcome).toBe("paid");
		expect(state.order.status).toBe("paid");
	});

	it("rejects a transfer to a different virtual account without touching the order", async () => {
		mocks.bankConfig.virtualAccount = "AGBSPX0CJ83EY8";
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(
			admin,
			transfer({ subAccount: "OTHERVIRTUAL99" }),
		);

		expect(outcome).toBe("unmatched");
		expect(state.rpcCalls).toHaveLength(0);
		expect(state.order.status).toBe("pending");
		expect(state.lastEvent).toMatchObject({
			order_id: null,
			outcome: "unmatched",
		});
	});

	it("rejects a transfer with a virtual account when none is configured", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder());

		const outcome = await processTransfer(
			admin,
			transfer({ subAccount: "AGBSPX0CJ83EY8" }),
		);

		expect(outcome).toBe("unmatched");
		expect(state.rpcCalls).toHaveLength(0);
		expect(state.order.status).toBe("pending");
		expect(state.lastEvent).toMatchObject({
			order_id: null,
			outcome: "unmatched",
		});
	});

	it("handles a concurrent activation race as a single paid order", async () => {
		const { admin, state } = createFakeAdmin(makePendingOrder(), {
			racePaid: true,
		});

		const outcome = await processTransfer(admin, transfer());

		expect(outcome).toBe("paid");
		expect(state.rpcCalls).toHaveLength(1);
		expect(state.order.status).toBe("paid");
		expect(state.lastEvent?.outcome).toBe("paid");
	});
});
