import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingOrder, BillingStatus } from "@/lib/sepay/types";
import { GET, getBillingStatus } from "./route";

const mockGetClaims = vi.fn();
const mockFrom = vi.fn();
const mockCountEq = vi.fn();
const mockGetUserEntitlement = vi.fn();
const mockIsPaid = vi.fn();
const mockGetRoomLimit = vi.fn();
const mockGetPendingOrder = vi.fn();
const mockToPublicOrder = vi.fn();
const mockGetSepayBankConfig = vi.fn();

vi.mock("@/lib/supabase-server", () => ({
	createSupabaseServerClient: vi.fn(() => ({
		auth: { getClaims: mockGetClaims },
		from: mockFrom,
	})),
}));

vi.mock("@/lib/entitlement", () => ({
	getUserEntitlement: (...args: unknown[]) => mockGetUserEntitlement(...args),
	isPaid: (...args: unknown[]) => mockIsPaid(...args),
	getRoomLimit: (...args: unknown[]) => mockGetRoomLimit(...args),
}));

vi.mock("@/lib/sepay/orders", () => ({
	getPendingOrder: (...args: unknown[]) => mockGetPendingOrder(...args),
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

describe("GET /api/billing/status", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockFrom.mockReturnValue({
			select: vi.fn().mockReturnValue({ eq: mockCountEq }),
		});
		mockCountEq.mockResolvedValue({ count: 0, error: null });
		mockGetClaims.mockResolvedValue({
			data: { claims: { sub: "test-user-id" } },
			error: null,
		});
		mockGetPendingOrder.mockResolvedValue(null);
		mockToPublicOrder.mockReturnValue(order);
		mockGetSepayBankConfig.mockReturnValue({
			bankName: "VPB",
			mainAccountNumber: "0000000001",
			virtualAccount: null,
			accountHolder: "Preview",
		});
		mockGetUserEntitlement.mockResolvedValue(null);
		mockIsPaid.mockReturnValue(false);
		mockGetRoomLimit.mockReturnValue(10);
	});

	it("serves the billing status through GET", async () => {
		const res = await GET();
		const data = (await res.json()) as BillingStatus;

		expect(res.status).toBe(200);
		expect(data.isPaid).toBe(false);
	});

	it("returns Free status when there is no pending order", async () => {
		const res = await getBillingStatus();
		const data = (await res.json()) as BillingStatus;

		expect(res.status).toBe(200);
		expect(data).toEqual({
			tier: null,
			isPaid: false,
			roomLimit: 10,
			roomCount: 0,
			paidThrough: null,
			pendingOrder: null,
		});
		expect(mockGetPendingOrder).toHaveBeenCalledOnce();
	});

	it("returns active Plus with its paid-through date", async () => {
		mockGetUserEntitlement.mockResolvedValue({
			id: "ent-1",
			userId: "test-user-id",
			tier: "quarterly",
			currentPeriodEnd: "2027-06-30T16:59:59.000Z",
		});
		mockIsPaid.mockReturnValue(true);
		mockGetRoomLimit.mockReturnValue(null);
		mockCountEq.mockResolvedValue({ count: 4, error: null });

		const res = await getBillingStatus();
		const data = (await res.json()) as BillingStatus;

		expect(res.status).toBe(200);
		expect(data).toEqual({
			tier: "quarterly",
			isPaid: true,
			roomLimit: null,
			roomCount: 4,
			paidThrough: "2027-06-30T16:59:59.000Z",
			pendingOrder: null,
		});
	});

	it("returns the pending order with a single read", async () => {
		mockCountEq.mockResolvedValue({ count: 4, error: null });
		mockGetPendingOrder.mockResolvedValue({
			id: "order-1",
			user_id: "test-user-id",
			reference: "LUMOA1B2C3",
			plan: "quarterly",
			amount_vnd: 300_000,
			status: "pending",
		});

		const res = await getBillingStatus();
		const data = (await res.json()) as BillingStatus;

		expect(res.status).toBe(200);
		expect(mockGetPendingOrder).toHaveBeenCalledOnce();
		expect(mockToPublicOrder).toHaveBeenCalledOnce();
		expect(mockToPublicOrder).toHaveBeenCalledWith(
			expect.objectContaining({ reference: "LUMOA1B2C3" }),
			{
				bankName: "VPB",
				mainAccountNumber: "0000000001",
				virtualAccount: null,
				accountHolder: "Preview",
			},
		);
		expect(data.pendingOrder).toEqual(order);
	});

	it.each<[string, { data: unknown; error: unknown }]>([
		["not authenticated", { data: null, error: null }],
		[
			"token verification fails",
			{ data: null, error: { message: "Invalid JWT signature" } },
		],
		["verified claims have no user id", { data: { claims: {} }, error: null }],
	])("returns 401 when %s", async (_case, claimsResult) => {
		mockGetClaims.mockResolvedValue(claimsResult);

		const res = await getBillingStatus();

		expect(res.status).toBe(401);
		expect(await res.json()).toEqual({ error: "Unauthorized" });
		expect(mockFrom).not.toHaveBeenCalled();
	});

	it("returns 500 when the room count query fails", async () => {
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		mockCountEq.mockResolvedValue({ count: null, error: { message: "boom" } });

		const res = await getBillingStatus();

		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: "Internal Server Error" });
		consoleSpy.mockRestore();
	});
});
