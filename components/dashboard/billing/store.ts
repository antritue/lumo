import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { apiRequest } from "@/lib/api/http";
import type { LoadStatus } from "@/lib/store/request-state";
import type { BillingStatus, BillingTier } from "./types";

interface BillingState {
	status: BillingStatus | null;
	billingStatus: LoadStatus;
	isCheckoutLoading: boolean;
	isPortalLoading: boolean;

	fetchStatus: () => Promise<void>;
	startCheckout: (tier: BillingTier) => Promise<string>;
	startPortal: () => Promise<string>;
	clearStore: () => void;
}

const initialState = {
	status: null,
	billingStatus: "idle" as LoadStatus,
	isCheckoutLoading: false,
	isPortalLoading: false,
};

export const useBillingStore = create<BillingState>()(
	devtools(
		(set, get) => ({
			...initialState,

			fetchStatus: async () => {
				const user = useAuthStore.getState().user;
				if (!user) return;

				if (get().billingStatus === "loading") return;

				set({ billingStatus: "loading" });

				try {
					const data = await apiRequest<BillingStatus>("/api/billing/status", {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch billing status",
					});

					set({ status: data, billingStatus: "loaded" });
				} catch (error) {
					console.error("Failed to fetch billing status:", error);
					set({ billingStatus: "failed" });
					throw error;
				}
			},

			startCheckout: async (tier) => {
				const user = useAuthStore.getState().user;
				if (!user) return "";

				set({ isCheckoutLoading: true });

				try {
					const data = await apiRequest<{ url: string }>(
						"/api/billing/checkout",
						{
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ tier }),
							credentials: "include",
							errorMessage: "Failed to start checkout",
						},
					);

					set({ isCheckoutLoading: false });
					return data.url;
				} catch (error) {
					console.error("Failed to start checkout:", error);
					set({ isCheckoutLoading: false });
					throw error;
				}
			},

			startPortal: async () => {
				const user = useAuthStore.getState().user;
				if (!user) return "";

				set({ isPortalLoading: true });

				try {
					const data = await apiRequest<{ url: string }>(
						"/api/billing/portal",
						{
							method: "GET",
							credentials: "include",
							errorMessage: "Failed to open customer portal",
						},
					);

					set({ isPortalLoading: false });
					return data.url;
				} catch (error) {
					console.error("Failed to open customer portal:", error);
					set({ isPortalLoading: false });
					throw error;
				}
			},

			clearStore: () => set(initialState),
		}),
		{ name: "billing" },
	),
);
