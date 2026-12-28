import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingOrder } from "@/lib/sepay/types";
import { cancelCheckout, createCheckout } from "./route";

const mockGetUser = vi.fn();
const mockGetOrCreatePendingOrder = vi.fn();
const mockCancelPendingOrder = vi.fn();
const mockToPublicOrder = vi.fn();
const mockGetSepayBankConfig = vi.fn();
const mockCreateAdmin = vi.fn();

vi.mock("@/lib/supabase-server", () => ({
	createSupabaseServerClient: vi.fn(() => ({
		auth: { getUser: mockGetUser },
	})),
}));

vi.mock("@/lib/supabase-admin", () => ({
	createSupabaseAdminClient: () => mockCreateAdmin(),
}));

vi.mock("@/lib/sepay/orders", () => ({
	getOrCreatePendingOrder: (...args: unknown[]) =>
		mockGetOrCreatePendingOrder(...args),
	cancelPendingOrder: (...args: unknown[]) => mockCancelPendingOrder(...args),
	toPublicOrder: (...args: unknown[]) => mockToPublicOrder(...args),
}));

vi.mock("@/lib/sepay/provider", () => ({
	getSepayBankConfig: () => mockGetSepayBankConfig(),
}));

const order: BillingOrder = {
	id: "order-1",
	plan: "quarterly",
	amountVnd: 300_000,
	qrUrl: "https://vietqr.app/img?acc=0000000001&bank=VPB",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
};

const bankConfig = {
	bankName: "VPB",
	mainAccountNumber: "0000000001",
	virtualAccount: null,
	accountHolder: "Preview",
};

beforeEach(() => {
	vi.clearAllMocks();
	mockCreateAdmin.mockReturnValue({});
	mockGetUser.mockResolvedValue({
		data: { user: { id: "test-user-id" } },
		error: null,
	});
});

describe("POST /api/billing/checkout", () => {
	beforeEach(() => {
		mockGetSepayBankConfig.mockReturnValue(bankConfig);
		mockToPublicOrder.mockReturnValue(order);
	});

	const createRequest = (body: Record<string, unknown>) =>
		new NextRequest("http://localhost:3000/api/billing/checkout", {
			method: "POST",
			body: JSON.stringify(body),
		});

	it("creates or reuses the pending SePay order and returns its QR order", async () => {
		mockGetOrCreatePendingOrder.mockResolvedValue({
			id: "order-1",
			user_id: "test-user-id",
			reference: "LUMOA1B2C3",
			plan: "quarterly",
			amount_vnd: 300_000,
		});

		const res = await createCheckout(createRequest({ plan: "quarterly" }));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data).toEqual({ order });
		expect(mockGetSepayBankConfig).toHaveBeenCalledOnce();
		expect(mockGetOrCreatePendingOrder).toHaveBeenCalledWith(
			mockCreateAdmin.mock.results[0].value,
			"test-user-id",
			"quarterly",
		);
		expect(mockToPublicOrder).toHaveBeenCalledWith(
			expect.objectContaining({ reference: "LUMOA1B2C3" }),
			bankConfig,
		);
	});

	it("returns 401 when not authenticated", async () => {
		mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

		const res = await createCheckout(createRequest({ plan: "quarterly" }));

		expect(res.status).toBe(401);
		expect(mockGetOrCreatePendingOrder).not.toHaveBeenCalled();
	});

	it.each([{ plan: "monthly" }, { plan: "lifetime" }, { tier: "monthly" }])(
		"returns 400 for an invalid plan payload %j",
		async (body) => {
			const res = await createCheckout(createRequest(body));

			expect(res.status).toBe(400);
			expect(mockGetSepayBankConfig).not.toHaveBeenCalled();
			expect(mockGetOrCreatePendingOrder).not.toHaveBeenCalled();
		},
	);

	it("returns 500 when order creation fails", async () => {
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		mockGetOrCreatePendingOrder.mockRejectedValue(new Error("DB down"));

		const res = await createCheckout(createRequest({ plan: "yearly" }));

		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: "Internal Server Error" });
		consoleSpy.mockRestore();
	});
});

describe("DELETE /api/billing/checkout", () => {
	beforeEach(() => {
		mockCancelPendingOrder.mockResolvedValue(true);
	});

	it("cancels the current pending order", async () => {
		const res = await cancelCheckout();
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data).toEqual({ cancelled: true });
		expect(mockCancelPendingOrder).toHaveBeenCalledWith(
			mockCreateAdmin.mock.results[0].value,
			"test-user-id",
		);
	});

	it("reports false when there was no pending order to cancel", async () => {
		mockCancelPendingOrder.mockResolvedValue(false);

		const res = await cancelCheckout();

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ cancelled: false });
	});

	it("returns 401 when not authenticated", async () => {
		mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

		const res = await cancelCheckout();

		expect(res.status).toBe(401);
		expect(mockCancelPendingOrder).not.toHaveBeenCalled();
	});

	it("returns 500 when cancelling fails", async () => {
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		mockCancelPendingOrder.mockRejectedValue(new Error("DB down"));

		const res = await cancelCheckout();

		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: "Internal Server Error" });
		consoleSpy.mockRestore();
	});
});
