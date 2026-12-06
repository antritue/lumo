import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { apiRequest, HttpError } from "@/lib/api/http";
import {
	isScopedRequestLoading,
	type LoadStatus,
	type ScopedRequest,
} from "@/lib/store/request-state";
import type { Tenant, TenantInput } from "./types";

export class RoomOccupiedError extends Error {
	constructor() {
		super("Room already has an active tenant");
		this.name = "RoomOccupiedError";
	}
}

interface TenantsState {
	tenants: Tenant[];
	tenantsStatus: LoadStatus;
	tenantRequest: ScopedRequest | null;

	// Actions
	fetchTenants: () => Promise<void>;
	fetchTenantByRoomId: (roomId: string) => Promise<void>;
	createTenant: (input: TenantInput) => Promise<void>;
	updateTenant: (id: string, input: TenantInput) => Promise<void>;
	deactivateTenant: (id: string) => Promise<void>;
	deleteTenant: (id: string) => Promise<void>;
	unassignByRoomId: (roomId: string) => void;
	clearStore: () => void;
}

function findOccupant(
	tenants: Tenant[],
	roomId: string | null,
	ignoreTenantId?: string,
): Tenant | undefined {
	if (!roomId) return undefined;
	return tenants.find(
		(tenant) => tenant.roomId === roomId && tenant.id !== ignoreTenantId,
	);
}

export const useTenantsStore = create<TenantsState>()(
	devtools(
		(set, get) => ({
			tenants: [],
			tenantsStatus: "idle",
			tenantRequest: null,

			fetchTenants: async () => {
				const { tenantsStatus } = get();
				const user = useAuthStore.getState().user;

				if (
					!user ||
					tenantsStatus === "loading" ||
					tenantsStatus === "loaded"
				) {
					return;
				}

				set({ tenantsStatus: "loading" });

				try {
					const data = await apiRequest<Tenant[]>("/api/tenants", {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch tenants",
					});

					set({ tenants: data, tenantsStatus: "loaded" });
				} catch (error) {
					console.error("Failed to fetch tenants:", error);
					set({ tenantsStatus: "failed" });
					throw error;
				}
			},

			fetchTenantByRoomId: async (roomId) => {
				const { tenantsStatus, tenantRequest } = get();
				const user = useAuthStore.getState().user;

				if (
					!user ||
					tenantsStatus === "loaded" ||
					isScopedRequestLoading(tenantRequest, roomId)
				) {
					return;
				}

				set({ tenantRequest: { id: roomId, status: "loading" } });

				try {
					const data = await apiRequest<Tenant | null>(
						`/api/rooms/${roomId}/tenant`,
						{
							method: "GET",
							credentials: "include",
							errorMessage: "Failed to fetch room tenant",
						},
					);

					set((state) => ({
						tenants: [
							...state.tenants.filter(
								(tenant) => tenant.roomId !== roomId && tenant.id !== data?.id,
							),
							...(data ? [data] : []),
						],
						tenantRequest: null,
					}));
				} catch (error) {
					console.error("Failed to fetch room tenant:", error);
					set({ tenantRequest: { id: roomId, status: "failed" } });
					throw error;
				}
			},

			createTenant: async (input) => {
				const user = useAuthStore.getState().user;

				if (findOccupant(get().tenants, input.roomId)) {
					throw new RoomOccupiedError();
				}

				if (user) {
					try {
						const data = await apiRequest<Tenant>("/api/tenants", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(input),
							credentials: "include",
							errorMessage: "Failed to create tenant",
						});

						set((state) => ({ tenants: [...state.tenants, data] }));
					} catch (error) {
						if (error instanceof HttpError && error.status === 409) {
							throw new RoomOccupiedError();
						}
						console.error("Failed to create tenant:", error);
						throw error;
					}
				} else {
					set((state) => ({
						tenants: [
							...state.tenants,
							{
								id: crypto.randomUUID(),
								userId: "",
								...input,
							},
						],
					}));
				}
			},

			updateTenant: async (id, input) => {
				const user = useAuthStore.getState().user;

				if (findOccupant(get().tenants, input.roomId, id)) {
					throw new RoomOccupiedError();
				}

				if (user) {
					try {
						const data = await apiRequest<Tenant>(`/api/tenants/${id}`, {
							method: "PATCH",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(input),
							credentials: "include",
							errorMessage: "Failed to update tenant",
						});

						set((state) => ({
							tenants: state.tenants.map((tenant) =>
								tenant.id === id ? data : tenant,
							),
						}));
					} catch (error) {
						if (error instanceof HttpError && error.status === 409) {
							throw new RoomOccupiedError();
						}
						console.error("Failed to update tenant:", error);
						throw error;
					}
				} else {
					set((state) => ({
						tenants: state.tenants.map((tenant) =>
							tenant.id === id ? { ...tenant, ...input } : tenant,
						),
					}));
				}
			},

			deactivateTenant: async (id) => {
				const tenant = get().tenants.find((item) => item.id === id);
				if (!tenant) return;

				await get().updateTenant(id, {
					fullName: tenant.fullName,
					roomId: null,
					phone: tenant.phone,
					email: tenant.email,
					notes: tenant.notes,
				});
			},

			deleteTenant: async (id) => {
				const user = useAuthStore.getState().user;

				if (user) {
					await apiRequest(`/api/tenants/${id}`, {
						method: "DELETE",
						credentials: "include",
						errorMessage: "Failed to delete tenant",
					}).catch((error) => {
						console.error("Failed to delete tenant:", error);
						throw error;
					});
				}

				set((state) => ({
					tenants: state.tenants.filter((tenant) => tenant.id !== id),
				}));
			},

			unassignByRoomId: (roomId) =>
				set((state) => ({
					tenants: state.tenants.map((tenant) =>
						tenant.roomId === roomId ? { ...tenant, roomId: null } : tenant,
					),
				})),

			clearStore: () =>
				set({
					tenants: [],
					tenantsStatus: "idle",
					tenantRequest: null,
				}),
		}),
		{ name: "tenants" },
	),
);
