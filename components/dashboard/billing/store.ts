import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { track } from "@/lib/analytics";
import { apiRequest } from "@/lib/api/http";
import type { PrepaidPlan } from "@/lib/constants";
import type {
	BillingOrder,
	BillingStatus,
	BillingSummary,
} from "@/lib/sepay/types";
import type { LoadStatus } from "@/lib/store/request-state";

const STATUS_ENDPOINT = "/api/billing/status";
const CHECKOUT_ENDPOINT = "/api/billing/checkout";

interface PaymentConfirmation {
	paidThrough: string | null;
}

interface BillingState {
	status: BillingSummary | null;
	pendingOrder: BillingOrder | null;
	billingStatus: LoadStatus;
	paymentConfirmation: PaymentConfirmation | null;

	fetchStatus: () => Promise<void>;
	refreshStatus: () => Promise<void>;
	startCheckout: (plan: PrepaidPlan) => Promise<BillingOrder>;
	cancelPendingOrder: () => Promise<void>;
	acknowledgePaymentConfirmation: () => void;
	clearStore: () => void;
}

const initialState = {
	status: null,
	pendingOrder: null,
	billingStatus: "idle" as LoadStatus,
	paymentConfirmation: null,
};

function confirmationForTransition(
	previousStatus: BillingSummary | null,
	nextStatus: BillingSummary,
	hadPendingOrder: boolean,
	hasPendingOrder: boolean,
): PaymentConfirmation | null {
	if (!hadPendingOrder || hasPendingOrder || !nextStatus.isPaid) {
		return null;
	}

	if (
		previousStatus?.isPaid &&
		previousStatus.paidThrough === nextStatus.paidThrough
	) {
		return null;
	}

	return { paidThrough: nextStatus.paidThrough };
}

export const useBillingStore = create<BillingState>()(
	devtools(
		(set, get) => {
			const loadStatus = async (showLoading: boolean) => {
				if (!useAuthStore.getState().user) return;
				if (get().billingStatus === "loading") return;

				const pendingOrderAtStart = get().pendingOrder;
				if (showLoading) {
					set({ billingStatus: "loading" });
				}

				try {
					const data = await apiRequest<BillingStatus>(STATUS_ENDPOINT, {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch billing status",
					});

					const { pendingOrder: fetchedPendingOrder, ...nextStatus } = data;
					set((state) => {
						// Keep a pending order changed locally while this request was in flight.
						const pendingOrderUnchanged =
							state.pendingOrder === pendingOrderAtStart;
						const confirmation = pendingOrderUnchanged
							? confirmationForTransition(
									state.status,
									nextStatus,
									pendingOrderAtStart !== null,
									fetchedPendingOrder !== null,
								)
							: null;

						return {
							status: nextStatus,
							pendingOrder: pendingOrderUnchanged
								? fetchedPendingOrder
								: state.pendingOrder,
							paymentConfirmation: confirmation ?? state.paymentConfirmation,
							billingStatus: "loaded",
						};
					});
				} catch (error) {
					console.error("Failed to update billing status:", error);
					if (get().billingStatus === "loading") {
						set({ billingStatus: "failed" });
					}
				}
			};

			return {
				...initialState,

				fetchStatus: () => loadStatus(true),

				refreshStatus: () => loadStatus(false),

				startCheckout: async (plan) => {
					const userId = useAuthStore.getState().user?.id;

					try {
						const data = await apiRequest<{ order: BillingOrder }>(
							CHECKOUT_ENDPOINT,
							{
								method: "POST",
								headers: { "Content-Type": "application/json" },
								body: JSON.stringify({ plan }),
								credentials: "include",
								errorMessage: "Failed to start checkout",
							},
						);

						if (userId && useAuthStore.getState().user?.id === userId) {
							set({ pendingOrder: data.order });
						}
						track("checkout_started", { plan });
						return data.order;
					} catch (error) {
						console.error("Failed to start checkout:", error);
						throw error;
					}
				},

				cancelPendingOrder: async () => {
					const userId = useAuthStore.getState().user?.id;
					const plan = get().pendingOrder?.plan ?? "unknown";

					try {
						await apiRequest(CHECKOUT_ENDPOINT, {
							method: "DELETE",
							credentials: "include",
							errorMessage: "Failed to cancel payment",
						});

						if (userId && useAuthStore.getState().user?.id === userId) {
							set({ pendingOrder: null });
						}
						track("checkout_cancelled", { plan });
					} catch (error) {
						console.error("Failed to cancel payment:", error);
						throw error;
					}
				},

				acknowledgePaymentConfirmation: () => {
					set({ paymentConfirmation: null });
				},

				clearStore: () => set(initialState),
			};
		},
		{ name: "billing" },
	),
);
