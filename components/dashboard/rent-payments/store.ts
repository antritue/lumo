import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { track } from "@/lib/analytics";
import { apiRequest } from "@/lib/api/http";
import {
	isScopedRequestLoading,
	type ScopedRequest,
} from "@/lib/store/request-state";
import type {
	PaymentRecord,
	PaymentStatus,
	RentPaymentChanges,
	ServiceCharge,
} from "./types";

interface RentPaymentsState {
	rentPayments: PaymentRecord[];
	serviceChargesByPaymentId: Record<string, ServiceCharge[]>;
	paymentsRequest: ScopedRequest | null;
	chargesRequest: ScopedRequest | null;

	// Actions
	fetchRentPaymentsByRoomId: (roomId: string) => Promise<void>;
	createRentPayment: (
		roomId: string,
		period: string,
		rentAmount: number,
		status?: PaymentStatus,
		payerTenantId?: string | null,
		payerName?: string | null,
	) => Promise<string>;
	updateRentPayment: (
		id: string,
		changes: RentPaymentChanges,
	) => Promise<string>;
	deleteRentPayment: (id: string) => Promise<void>;
	saveRentPaymentCharges: (
		paymentId: string,
		charges: ServiceCharge[],
	) => Promise<void>;
	fetchRentPaymentChargesByRoomId: (
		roomId: string,
	) => Promise<Record<string, ServiceCharge[]>>;
	clearStore: () => void;
}

export const useRentPaymentsStore = create<RentPaymentsState>()(
	devtools(
		(set, get) => ({
			rentPayments: [],
			serviceChargesByPaymentId: {},
			paymentsRequest: null,
			chargesRequest: null,

			fetchRentPaymentsByRoomId: async (roomId: string) => {
				const user = useAuthStore.getState().user;
				if (!user) return;

				if (isScopedRequestLoading(get().paymentsRequest, roomId)) return;

				set({ paymentsRequest: { id: roomId, status: "loading" } });

				try {
					const data = await apiRequest<PaymentRecord[]>(
						`/api/rent-payments?roomId=${roomId}`,
						{
							method: "GET",
							credentials: "include",
							errorMessage: "Failed to fetch rent payments",
						},
					);

					set((state) => ({
						rentPayments: [
							...state.rentPayments.filter((p) => p.roomId !== roomId),
							...data,
						],
						paymentsRequest: null,
					}));
				} catch (error) {
					console.error("Failed to fetch rent payments:", error);
					set({ paymentsRequest: { id: roomId, status: "failed" } });
					throw error;
				}
			},

			createRentPayment: async (
				roomId,
				period,
				rentAmount,
				status = "pending",
				payerTenantId = null,
				payerName = null,
			) => {
				const user = useAuthStore.getState().user;

				if (user) {
					const data = await apiRequest<PaymentRecord>("/api/rent-payments", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							roomId,
							period,
							rentAmount,
							status,
							payerTenantId,
							payerName,
						}),
						credentials: "include",
						errorMessage: "Failed to create rent payment",
					}).catch((error) => {
						console.error("Failed to create rent payment:", error);
						throw error;
					});

					set((state) => ({
						rentPayments: [...state.rentPayments, data],
					}));
					track("payment_recorded", { mode: "user", status });

					return data.id;
				}

				const id = crypto.randomUUID();
				set((state) => ({
					rentPayments: [
						...state.rentPayments,
						{
							id,
							roomId,
							period,
							rentAmount,
							status,
							payerTenantId,
							payerName,
						},
					],
				}));
				track("payment_recorded", { mode: "guest", status });
				return id;
			},

			updateRentPayment: async (id, changes) => {
				const user = useAuthStore.getState().user;

				if (user) {
					const data = await apiRequest<PaymentRecord>(
						`/api/rent-payments/${id}`,
						{
							method: "PATCH",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(changes),
							credentials: "include",
							errorMessage: "Failed to update rent payment",
						},
					).catch((error) => {
						console.error("Failed to update rent payment:", error);
						throw error;
					});

					set((state) => ({
						rentPayments: state.rentPayments.map((payment) =>
							payment.id === id ? data : payment,
						),
					}));

					return data.id;
				}

				set((state) => ({
					rentPayments: state.rentPayments.map((payment) =>
						payment.id === id ? { ...payment, ...changes } : payment,
					),
				}));
				return id;
			},

			deleteRentPayment: async (id) => {
				const user = useAuthStore.getState().user;

				if (user) {
					await apiRequest(`/api/rent-payments/${id}`, {
						method: "DELETE",
						credentials: "include",
						errorMessage: "Failed to delete rent payment",
					}).catch((error) => {
						console.error("Failed to delete rent payment:", error);
						throw error;
					});
				}

				set((state) => ({
					rentPayments: state.rentPayments.filter(
						(payment) => payment.id !== id,
					),
				}));
			},

			saveRentPaymentCharges: async (paymentId, charges) => {
				const user = useAuthStore.getState().user;

				let saved = charges;

				if (user) {
					const payload = charges.map(({ total: _total, ...rest }) => rest);

					saved = await apiRequest<ServiceCharge[]>(
						`/api/rent-payments/${paymentId}/service-charges`,
						{
							method: "PATCH",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(payload),
							credentials: "include",
							errorMessage: "Failed to save rent payment charges",
						},
					).catch((error) => {
						console.error("Failed to save rent payment charges:", error);
						throw error;
					});
				}

				set((state) => ({
					serviceChargesByPaymentId: {
						...state.serviceChargesByPaymentId,
						[paymentId]: saved,
					},
				}));
			},

			fetchRentPaymentChargesByRoomId: async (roomId) => {
				const user = useAuthStore.getState().user;

				if (!user) {
					const { rentPayments, serviceChargesByPaymentId } = get();
					const result: Record<string, ServiceCharge[]> = {};
					for (const payment of rentPayments) {
						if (
							payment.roomId === roomId &&
							serviceChargesByPaymentId[payment.id] !== undefined
						) {
							result[payment.id] = serviceChargesByPaymentId[payment.id];
						}
					}
					return result;
				}

				if (isScopedRequestLoading(get().chargesRequest, roomId)) return {};

				set({ chargesRequest: { id: roomId, status: "loading" } });

				try {
					const data = await apiRequest<Record<string, ServiceCharge[]>>(
						`/api/rooms/${roomId}/rent-payment-charges`,
						{
							method: "GET",
							credentials: "include",
							errorMessage: "Failed to fetch rent payment charges",
						},
					);

					set((state) => ({
						chargesRequest: null,
						serviceChargesByPaymentId: {
							...state.serviceChargesByPaymentId,
							...data,
						},
					}));
					return data;
				} catch (error) {
					console.error("Failed to fetch rent payment charges:", error);
					set({ chargesRequest: null });
					throw error;
				}
			},

			clearStore: () =>
				set({
					rentPayments: [],
					serviceChargesByPaymentId: {},
					paymentsRequest: null,
					chargesRequest: null,
				}),
		}),
		{ name: "rent-payments" },
	),
);
