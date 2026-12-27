import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	cancelPendingOrder,
	getOrCreatePendingOrder,
	type OrderRow,
	toPublicOrder,
} from "./orders";
import { PG_UNIQUE_VIOLATION } from "./types";

const mocks = vi.hoisted(() => ({
	generateOrderReference: vi.fn(),
	buildVietQrUrl: vi.fn(),
	getReceivingAccount: vi.fn(),
}));

vi.mock("@/lib/sepay/provider", () => ({
	buildVietQrUrl: (...args: unknown[]) => mocks.buildVietQrUrl(...args),
	generateOrderReference: () => mocks.generateOrderReference(),
	getReceivingAccount: (...args: unknown[]) =>
		mocks.getReceivingAccount(...args),
}));

function makeOrder(overrides: Partial<OrderRow> = {}): OrderRow {
	return {
		id: "order-1",
		user_id: "user-1",
		reference: "LUMOA1B2C3",
		plan: "quarterly",
		amount_vnd: 300_000,
		status: "pending",
		created_at: new Date().toISOString(),
		paid_at: null,
		paid_transaction_source: null,
		paid_transaction_id: null,
		paid_bank_reference: null,
		...overrides,
	};
}

type Filter = (order: OrderRow) => boolean;

function createOrdersAdmin(initial: OrderRow[]) {
	const state = {
		orders: initial.map((order) => ({ ...order })),
	};
	let nextId = state.orders.length + 1;

	const admin = {
		from(table: string) {
			if (table !== "orders") {
				throw new Error(`Unexpected table ${table}`);
			}

			return {
				select: () => {
					const filters: Filter[] = [];
					const builder = {
						eq(column: keyof OrderRow, value: unknown) {
							filters.push((order) => order[column] === value);
							return builder;
						},
						maybeSingle: async () => {
							const found = state.orders.find((order) =>
								filters.every((filter) => filter(order)),
							);
							return { data: found ? { ...found } : null, error: null };
						},
					};
					return builder;
				},
				insert: (rows: Partial<OrderRow>[]) => ({
					select: () => ({
						single: async () => {
							const row = rows[0];
							const duplicateReference = state.orders.some(
								(order) => order.reference === row.reference,
							);
							const duplicatePending = state.orders.some(
								(order) =>
									order.user_id === row.user_id && order.status === "pending",
							);
							if (duplicateReference || duplicatePending) {
								return {
									data: null,
									error: { code: PG_UNIQUE_VIOLATION },
								};
							}

							const created: OrderRow = {
								id: `order-${nextId++}`,
								user_id: row.user_id ?? "user-1",
								reference: row.reference ?? "LUMONEW001",
								plan: row.plan ?? "quarterly",
								amount_vnd: row.amount_vnd ?? 300_000,
								status: "pending",
								created_at: new Date().toISOString(),
								paid_at: null,
								paid_transaction_source: null,
								paid_transaction_id: null,
								paid_bank_reference: null,
							};
							state.orders.push(created);
							return { data: { ...created }, error: null };
						},
					}),
				}),
				update: (values: Partial<OrderRow>) => {
					const filters: Filter[] = [];
					const apply = () => {
						const matched = state.orders.filter((order) =>
							filters.every((filter) => filter(order)),
						);
						for (const order of matched) {
							Object.assign(order, values);
						}
						return matched.map((order) => ({ ...order }));
					};
					const builder = {
						eq(column: keyof OrderRow, value: unknown) {
							filters.push((order) => order[column] === value);
							return builder;
						},
						select: () => ({
							maybeSingle: async () => {
								const rows = apply();
								return { data: rows[0] ?? null, error: null };
							},
						}),
					};
					return builder;
				},
			};
		},
	} as unknown as SupabaseClient;

	return { admin, state };
}

describe("getOrCreatePendingOrder", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.generateOrderReference.mockReturnValue("LUMONEW001");
	});

	it("creates a pending order when the user has none", async () => {
		const { admin, state } = createOrdersAdmin([]);

		const order = await getOrCreatePendingOrder(admin, "user-1", "yearly");

		expect(order).toMatchObject({
			user_id: "user-1",
			reference: "LUMONEW001",
			plan: "yearly",
			amount_vnd: 1_000_000,
			status: "pending",
		});
		expect(state.orders).toHaveLength(1);
	});

	it("returns the current pending order unchanged when the plan matches", async () => {
		const existing = makeOrder();
		const { admin, state } = createOrdersAdmin([existing]);

		const order = await getOrCreatePendingOrder(admin, "user-1", "quarterly");

		expect(order).toEqual(existing);
		expect(state.orders).toEqual([existing]);
	});

	it("switches plan and amount in place, keeping the same id and reference", async () => {
		const existing = makeOrder();
		const { admin, state } = createOrdersAdmin([existing]);

		const order = await getOrCreatePendingOrder(admin, "user-1", "yearly");

		expect(order).toMatchObject({
			id: "order-1",
			reference: "LUMOA1B2C3",
			plan: "yearly",
			amount_vnd: 1_000_000,
			status: "pending",
		});
		expect(state.orders).toHaveLength(1);
		expect(state.orders[0]).toMatchObject({
			id: "order-1",
			plan: "yearly",
			amount_vnd: 1_000_000,
			status: "pending",
		});
	});

	it("reuses a pending order regardless of age", async () => {
		const stale = makeOrder({
			created_at: "2020-01-01T00:00:00.000Z",
		});
		const { admin, state } = createOrdersAdmin([stale]);

		const order = await getOrCreatePendingOrder(admin, "user-1", "quarterly");

		expect(order).toEqual(stale);
		expect(state.orders).toEqual([stale]);
	});
});

describe("toPublicOrder", () => {
	const bankConfig = {
		bankName: "VPB",
		mainAccountNumber: "0000002313",
		virtualAccount: "AGBSPX0CJ83EY8",
		accountHolder: "LUMO",
	};

	beforeEach(() => {
		vi.clearAllMocks();
		mocks.getReceivingAccount.mockReturnValue("AGBSPX0CJ83EY8");
		mocks.buildVietQrUrl.mockReturnValue(
			"https://vietqr.app/img?acc=AGBSPX0CJ83EY8",
		);
	});

	it("delegates the receiving account and QR URL to the provider", () => {
		const order = toPublicOrder(makeOrder(), bankConfig);

		expect(mocks.getReceivingAccount).toHaveBeenCalledWith(bankConfig);
		expect(mocks.buildVietQrUrl).toHaveBeenCalledWith(
			300_000,
			"LUMOA1B2C3",
			bankConfig,
		);
		expect(order).toMatchObject({
			accountNumber: "AGBSPX0CJ83EY8",
			qrUrl: "https://vietqr.app/img?acc=AGBSPX0CJ83EY8",
			bankName: "VPB",
		});
	});
});

describe("cancelPendingOrder", () => {
	it("cancels the user's pending order and reports whether one existed", async () => {
		const { admin, state } = createOrdersAdmin([makeOrder()]);

		expect(await cancelPendingOrder(admin, "user-1")).toBe(true);
		expect(state.orders[0].status).toBe("cancelled");
		expect(await cancelPendingOrder(admin, "user-1")).toBe(false);
	});

	it("does not touch another user's pending order", async () => {
		const other = makeOrder({ id: "order-2", user_id: "user-2" });
		const { admin, state } = createOrdersAdmin([other]);

		expect(await cancelPendingOrder(admin, "user-1")).toBe(false);
		expect(state.orders[0].status).toBe("pending");
	});
});
