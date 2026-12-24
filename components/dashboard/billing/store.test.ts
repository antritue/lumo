import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/components/dashboard/auth/store";
import type { BillingOrder, BillingStatus } from "@/lib/sepay/types";
import { useBillingStore } from "./store";

const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockStatus = (overrides: Partial<BillingStatus> = {}): BillingStatus => ({
	tier: null,
	isPaid: false,
	roomLimit: 10,
	roomCount: 0,
	paidThrough: null,
	pendingOrder: null,
	...overrides,
});

const mockOrder = (overrides: Partial<BillingOrder> = {}): BillingOrder => ({
	id: "order-1",
	plan: "quarterly",
	amountVnd: 300_000,
	qrUrl: "https://vietqr.app/img?acc=0000000001&bank=VPB",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
	...overrides,
});

const jsonResponse = (data: unknown) => ({
	ok: true,
	json: async () => data,
});

type JsonResponse = ReturnType<typeof jsonResponse>;

const deferred = <T>() => {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((res) => {
		resolve = res;
	});
	return { promise, resolve };
};

const authenticate = () => {
	useAuthStore.setState({ user: { id: "user-123" } as User });
};

describe("BillingStore", () => {
	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		useBillingStore.getState().clearStore();
		useAuthStore.setState({ user: null });
		mockFetch.mockReset();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("fetchStatus", () => {
		it("does not fetch when unauthenticated", async () => {
			await useBillingStore.getState().fetchStatus();

			expect(mockFetch).not.toHaveBeenCalled();
			expect(useBillingStore.getState().billingStatus).toBe("idle");
		});

		it("shows loading, then stores the summary and pending order separately", async () => {
			authenticate();
			const order = mockOrder();
			const response = mockStatus({
				tier: "yearly",
				isPaid: true,
				roomLimit: null,
				paidThrough: "2027-06-30T16:59:59.000Z",
				pendingOrder: order,
			});
			const { pendingOrder: storedOrder, ...summary } = response;
			const pending = deferred<JsonResponse>();
			mockFetch.mockReturnValueOnce(pending.promise);

			const request = useBillingStore.getState().fetchStatus();
			expect(useBillingStore.getState().billingStatus).toBe("loading");

			pending.resolve(jsonResponse(response));
			await request;

			expect(useBillingStore.getState()).toMatchObject({
				status: summary,
				pendingOrder: storedOrder,
				billingStatus: "loaded",
			});
		});

		it("sets billingStatus to failed on error without rejecting", async () => {
			authenticate();
			mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

			await expect(
				useBillingStore.getState().fetchStatus(),
			).resolves.toBeUndefined();

			expect(useBillingStore.getState().billingStatus).toBe("failed");
		});
	});

	describe("refreshStatus", () => {
		it("keeps the loaded state while refreshing and applies the result", async () => {
			authenticate();
			useBillingStore.setState({ billingStatus: "loaded" });
			const pending = deferred<JsonResponse>();
			mockFetch.mockReturnValueOnce(pending.promise);

			const request = useBillingStore.getState().refreshStatus();
			expect(useBillingStore.getState().billingStatus).toBe("loaded");

			pending.resolve(jsonResponse(mockStatus({ roomCount: 7 })));
			await request;

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/billing/status",
				expect.objectContaining({ method: "GET" }),
			);
			expect(useBillingStore.getState().status?.roomCount).toBe(7);
			expect(useBillingStore.getState().billingStatus).toBe("loaded");
		});

		it("keeps the loaded state and resolves when a refresh fails", async () => {
			authenticate();
			useBillingStore.setState({ billingStatus: "loaded" });
			mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

			await expect(
				useBillingStore.getState().refreshStatus(),
			).resolves.toBeUndefined();

			expect(useBillingStore.getState().billingStatus).toBe("loaded");
		});

		it("does not start another request while status is loading", async () => {
			authenticate();
			const pending = deferred<JsonResponse>();
			mockFetch.mockReturnValueOnce(pending.promise);

			const request = useBillingStore.getState().fetchStatus();
			await useBillingStore.getState().refreshStatus();

			expect(mockFetch).toHaveBeenCalledTimes(1);

			pending.resolve(jsonResponse(mockStatus()));
			await request;

			expect(useBillingStore.getState().billingStatus).toBe("loaded");
		});

		it("keeps a pending order created while a refresh is in flight", async () => {
			authenticate();
			useBillingStore.setState({ billingStatus: "loaded" });
			const order = mockOrder();
			const pending = deferred<JsonResponse>();
			mockFetch
				.mockReturnValueOnce(pending.promise)
				.mockResolvedValueOnce(jsonResponse({ order }));

			const refresh = useBillingStore.getState().refreshStatus();
			await useBillingStore.getState().startCheckout("quarterly");
			pending.resolve(jsonResponse(mockStatus({ pendingOrder: null })));
			await refresh;

			expect(useBillingStore.getState().pendingOrder).toEqual(order);
		});
	});

	describe("payment confirmation", () => {
		it("records a confirmation when a pending order clears into a paid plan", async () => {
			authenticate();
			useBillingStore.setState({
				status: mockStatus(),
				pendingOrder: mockOrder(),
				billingStatus: "loaded",
			});
			mockFetch.mockResolvedValueOnce(
				jsonResponse(
					mockStatus({
						tier: "yearly",
						isPaid: true,
						roomLimit: null,
						paidThrough: "2027-06-30T16:59:59.000Z",
					}),
				),
			);

			await useBillingStore.getState().refreshStatus();

			expect(useBillingStore.getState().paymentConfirmation).toEqual({
				paidThrough: "2027-06-30T16:59:59.000Z",
			});
		});

		it("records a confirmation when a renewal extends the paid-through date", async () => {
			authenticate();
			useBillingStore.setState({
				status: mockStatus({
					tier: "quarterly",
					isPaid: true,
					roomLimit: null,
					paidThrough: "2027-06-30T16:59:59.000Z",
				}),
				pendingOrder: mockOrder(),
				billingStatus: "loaded",
			});
			mockFetch.mockResolvedValueOnce(
				jsonResponse(
					mockStatus({
						tier: "yearly",
						isPaid: true,
						roomLimit: null,
						paidThrough: "2028-06-30T16:59:59.000Z",
					}),
				),
			);

			await useBillingStore.getState().refreshStatus();

			expect(useBillingStore.getState().paymentConfirmation).toEqual({
				paidThrough: "2028-06-30T16:59:59.000Z",
			});
		});

		it("does not confirm when an already-paid renewal clears without extending the period", async () => {
			authenticate();
			const paidStatus = mockStatus({
				tier: "quarterly",
				isPaid: true,
				roomLimit: null,
				paidThrough: "2027-06-30T16:59:59.000Z",
			});
			useBillingStore.setState({
				status: paidStatus,
				pendingOrder: mockOrder(),
				billingStatus: "loaded",
			});
			mockFetch.mockResolvedValueOnce(jsonResponse(paidStatus));

			await useBillingStore.getState().refreshStatus();

			expect(useBillingStore.getState().paymentConfirmation).toBeNull();
		});

		it("does not confirm when a pending order clears without payment", async () => {
			authenticate();
			useBillingStore.setState({
				status: mockStatus(),
				pendingOrder: mockOrder(),
				billingStatus: "loaded",
			});
			mockFetch.mockResolvedValueOnce(jsonResponse(mockStatus()));

			await useBillingStore.getState().refreshStatus();

			expect(useBillingStore.getState().paymentConfirmation).toBeNull();
		});

		it("clears the confirmation when acknowledged", () => {
			useBillingStore.setState({
				paymentConfirmation: { paidThrough: "2027-06-30T16:59:59.000Z" },
			});

			useBillingStore.getState().acknowledgePaymentConfirmation();

			expect(useBillingStore.getState().paymentConfirmation).toBeNull();
		});
	});

	describe("startCheckout", () => {
		it("surfaces the API error when unauthenticated", async () => {
			mockFetch.mockResolvedValueOnce({ ok: false, status: 401 });

			await expect(
				useBillingStore.getState().startCheckout("quarterly"),
			).rejects.toThrow("Failed to start checkout");
			expect(mockFetch).toHaveBeenCalledTimes(1);
		});

		it("posts the plan and stores the pending order even before status loads", async () => {
			authenticate();
			const order = mockOrder();
			mockFetch.mockResolvedValueOnce(jsonResponse({ order }));

			const result = await useBillingStore
				.getState()
				.startCheckout("quarterly");

			expect(result).toEqual(order);
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/billing/checkout",
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify({ plan: "quarterly" }),
				}),
			);
			expect(useBillingStore.getState().pendingOrder).toEqual(order);
		});

		it("throws on checkout failure", async () => {
			authenticate();
			mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

			await expect(
				useBillingStore.getState().startCheckout("yearly"),
			).rejects.toThrow();
		});

		it("does not store the order after sign-out during checkout", async () => {
			authenticate();
			const order = mockOrder();
			const pending = deferred<JsonResponse>();
			mockFetch.mockReturnValueOnce(pending.promise);

			const request = useBillingStore.getState().startCheckout("quarterly");
			useAuthStore.setState({ user: null });
			pending.resolve(jsonResponse({ order }));
			await request;

			expect(useBillingStore.getState().pendingOrder).toBeNull();
		});
	});

	describe("cancelPendingOrder", () => {
		it("surfaces the API error when unauthenticated", async () => {
			mockFetch.mockResolvedValueOnce({ ok: false, status: 401 });

			await expect(
				useBillingStore.getState().cancelPendingOrder(),
			).rejects.toThrow("Failed to cancel payment");
			expect(mockFetch).toHaveBeenCalledTimes(1);
		});

		it("deletes the pending order and clears it", async () => {
			authenticate();
			useBillingStore.setState({ pendingOrder: mockOrder() });
			mockFetch.mockResolvedValueOnce(jsonResponse({ cancelled: true }));

			await useBillingStore.getState().cancelPendingOrder();

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/billing/checkout",
				expect.objectContaining({ method: "DELETE" }),
			);
			expect(useBillingStore.getState().pendingOrder).toBeNull();
		});

		it("keeps the pending order when cancellation fails", async () => {
			authenticate();
			const order = mockOrder();
			useBillingStore.setState({ pendingOrder: order });
			mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

			await expect(
				useBillingStore.getState().cancelPendingOrder(),
			).rejects.toThrow();

			expect(useBillingStore.getState().pendingOrder).toEqual(order);
		});
	});

	describe("clearStore", () => {
		it("resets all state", () => {
			useBillingStore.setState({
				status: mockStatus({ isPaid: true }),
				pendingOrder: mockOrder(),
				billingStatus: "loaded",
				paymentConfirmation: { paidThrough: "2027-06-30T16:59:59.000Z" },
			});

			useBillingStore.getState().clearStore();

			expect(useBillingStore.getState()).toMatchObject({
				status: null,
				pendingOrder: null,
				billingStatus: "idle",
				paymentConfirmation: null,
			});
		});
	});
});
