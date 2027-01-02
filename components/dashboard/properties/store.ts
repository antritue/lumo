import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import { useRoomsStore } from "@/components/dashboard/rooms/store";
import { track } from "@/lib/analytics";
import { apiRequest } from "@/lib/api/http";
import type { LoadStatus } from "@/lib/store/request-state";
import type { Property } from "./types";

interface PropertiesState {
	properties: Property[];
	propertiesStatus: LoadStatus;

	// Actions
	fetchProperties: () => Promise<void>;
	createProperty: (name: string) => Promise<void>;
	updateProperty: (id: string, name: string) => Promise<void>;
	deleteProperty: (id: string) => Promise<void>;
	clearStore: () => void;
}

export const usePropertiesStore = create<PropertiesState>()(
	devtools(
		(set, get) => ({
			properties: [],
			propertiesStatus: "idle",

			fetchProperties: async () => {
				const user = useAuthStore.getState().user;
				const { propertiesStatus } = get();

				if (
					!user ||
					propertiesStatus === "loading" ||
					propertiesStatus === "loaded"
				) {
					return;
				}

				set({ propertiesStatus: "loading" });

				try {
					const properties = await apiRequest<Property[]>("/api/properties", {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch properties",
					});

					set({ properties, propertiesStatus: "loaded" });
				} catch (error) {
					console.error("Failed to fetch properties:", error);
					set({ propertiesStatus: "failed" });
					throw error;
				}
			},

			createProperty: async (name) => {
				const user = useAuthStore.getState().user;

				const created: Property = user
					? await apiRequest<Property>("/api/properties", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ name }),
							credentials: "include",
							errorMessage: "Failed to create property",
						}).catch((error) => {
							console.error("Failed to create property:", error);
							throw error;
						})
					: { id: crypto.randomUUID(), userId: "", name };

				set((state) => ({ properties: [...state.properties, created] }));
				track("property_created", { mode: user ? "user" : "guest" });
			},

			updateProperty: async (id, name) => {
				const user = useAuthStore.getState().user;

				let updated: Property;
				if (user) {
					updated = await apiRequest<Property>(`/api/properties/${id}`, {
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ name }),
						credentials: "include",
						errorMessage: "Failed to update property",
					}).catch((error) => {
						console.error("Failed to update property:", error);
						throw error;
					});
				} else {
					const existing = get().properties.find(
						(property) => property.id === id,
					);
					if (!existing) return;
					updated = { ...existing, name };
				}

				set((state) => ({
					properties: state.properties.map((property) =>
						property.id === id ? updated : property,
					),
				}));
			},

			deleteProperty: async (id) => {
				if (useAuthStore.getState().user) {
					await apiRequest(`/api/properties/${id}`, {
						method: "DELETE",
						credentials: "include",
						errorMessage: "Failed to delete property",
					}).catch((error) => {
						console.error("Failed to delete property:", error);
						throw error;
					});
				}

				const propertyRoomIds = useRoomsStore
					.getState()
					.rooms.filter((room) => room.propertyId === id)
					.map((room) => room.id);

				set((state) => ({
					properties: state.properties.filter((property) => property.id !== id),
				}));
				useRoomsStore.setState((state) => ({
					rooms: state.rooms.filter((room) => room.propertyId !== id),
				}));
				useRentPaymentsStore.setState((state) => ({
					rentPayments: state.rentPayments.filter(
						(payment) => !propertyRoomIds.includes(payment.roomId),
					),
				}));
			},

			clearStore: () => set({ properties: [], propertiesStatus: "idle" }),
		}),
		{ name: "properties" },
	),
);
