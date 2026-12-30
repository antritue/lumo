import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { apiRequest, HttpError } from "@/lib/api/http";
import {
	isScopedRequestLoading,
	type ScopedRequest,
} from "@/lib/store/request-state";
import type { PropertyService } from "./types";

export class DuplicatePropertyServiceError extends Error {
	constructor() {
		super("A service with this name already exists");
		this.name = "DuplicatePropertyServiceError";
	}
}

function hasDuplicateServiceName(
	services: PropertyService[] | undefined,
	serviceName: string | undefined,
	excludeServiceId?: string,
): boolean {
	if (serviceName === undefined) return false;
	return (services ?? []).some(
		(service) =>
			service.id !== excludeServiceId && service.serviceName === serviceName,
	);
}

interface PropertyServicesState {
	propertyServicesByPropertyId: Record<string, PropertyService[]>;
	propertyServicesRequest: ScopedRequest | null;

	fetchPropertyServices: (propertyId: string) => Promise<void>;
	addPropertyService: (
		propertyId: string,
		data: {
			serviceName: string;
			unitLabel: string | null;
			pricingType: "flat" | "variable";
			flatAmount: number | null;
			unitPrice: number | null;
			isMetered?: boolean;
		},
	) => Promise<void>;
	updatePropertyService: (
		propertyId: string,
		serviceId: string,
		data: {
			pricingType?: "flat" | "variable";
			flatAmount?: number | null;
			unitPrice?: number | null;
			serviceName?: string;
			unitLabel?: string | null;
			isMetered?: boolean;
		},
	) => Promise<void>;
	deletePropertyService: (
		propertyId: string,
		serviceId: string,
	) => Promise<void>;
	clearStore: () => void;
}

export const usePropertyServicesStore = create<PropertyServicesState>()(
	devtools(
		(set, get) => ({
			propertyServicesByPropertyId: {},
			propertyServicesRequest: null,

			fetchPropertyServices: async (propertyId) => {
				const user = useAuthStore.getState().user;

				if (!user) return;

				const { propertyServicesRequest, propertyServicesByPropertyId } = get();
				if (isScopedRequestLoading(propertyServicesRequest, propertyId)) return;
				if (propertyId in propertyServicesByPropertyId) return;

				set({
					propertyServicesRequest: { id: propertyId, status: "loading" },
				});

				try {
					const data = await apiRequest<PropertyService[]>(
						`/api/properties/${propertyId}/services`,
						{
							method: "GET",
							credentials: "include",
							errorMessage: "Failed to fetch property services",
						},
					);

					const sortByServiceName = (items: PropertyService[]) =>
						items.sort((a, b) => a.serviceName.localeCompare(b.serviceName));

					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: sortByServiceName(data),
						},
						propertyServicesRequest: null,
					}));
				} catch (error) {
					console.error("Failed to fetch property services:", error);
					set({
						propertyServicesRequest: { id: propertyId, status: "failed" },
					});
					throw error;
				}
			},

			addPropertyService: async (propertyId, data) => {
				const user = useAuthStore.getState().user;

				if (!user) {
					if (
						hasDuplicateServiceName(
							get().propertyServicesByPropertyId[propertyId],
							data.serviceName,
						)
					) {
						throw new DuplicatePropertyServiceError();
					}

					const newService: PropertyService = {
						id: crypto.randomUUID(),
						propertyId,
						serviceName: data.serviceName,
						unitLabel: data.unitLabel,
						pricingType: data.pricingType,
						flatAmount: data.flatAmount,
						unitPrice: data.unitPrice,
						isMetered: data.isMetered ?? false,
					};

					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: [
								...(state.propertyServicesByPropertyId[propertyId] ?? []),
								newService,
							].sort((a, b) => a.serviceName.localeCompare(b.serviceName)),
						},
					}));
					return;
				}

				try {
					const responseData = await apiRequest<PropertyService>(
						`/api/properties/${propertyId}/services`,
						{
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(data),
							credentials: "include",
							errorMessage: "Failed to add property service",
						},
					);

					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: [
								...(state.propertyServicesByPropertyId[propertyId] ?? []),
								responseData,
							].sort((a, b) => a.serviceName.localeCompare(b.serviceName)),
						},
					}));
				} catch (error) {
					if (error instanceof HttpError && error.status === 409) {
						throw new DuplicatePropertyServiceError();
					}
					console.error("Failed to add property service:", error);
					throw error;
				}
			},

			updatePropertyService: async (propertyId, serviceId, data) => {
				const user = useAuthStore.getState().user;

				if (!user) {
					if (
						hasDuplicateServiceName(
							get().propertyServicesByPropertyId[propertyId],
							data.serviceName,
							serviceId,
						)
					) {
						throw new DuplicatePropertyServiceError();
					}

					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: (
								state.propertyServicesByPropertyId[propertyId] ?? []
							).map((propertyService) =>
								propertyService.id === serviceId
									? { ...propertyService, ...data }
									: propertyService,
							),
						},
					}));
					return;
				}

				try {
					const responseData = await apiRequest<Partial<PropertyService>>(
						`/api/properties/${propertyId}/services/${serviceId}`,
						{
							method: "PATCH",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(data),
							credentials: "include",
							errorMessage: "Failed to update property service",
						},
					);

					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: (
								state.propertyServicesByPropertyId[propertyId] ?? []
							).map((propertyService) =>
								propertyService.id === serviceId
									? { ...propertyService, ...responseData }
									: propertyService,
							),
						},
					}));
				} catch (error) {
					if (error instanceof HttpError && error.status === 409) {
						throw new DuplicatePropertyServiceError();
					}
					console.error("Failed to update property service:", error);
					throw error;
				}
			},

			deletePropertyService: async (propertyId, serviceId) => {
				const user = useAuthStore.getState().user;

				if (!user) {
					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: (
								state.propertyServicesByPropertyId[propertyId] ?? []
							).filter((propertyService) => propertyService.id !== serviceId),
						},
					}));
					return;
				}

				try {
					await apiRequest(
						`/api/properties/${propertyId}/services/${serviceId}`,
						{
							method: "DELETE",
							credentials: "include",
							errorMessage: "Failed to remove property service",
						},
					);

					set((state) => ({
						propertyServicesByPropertyId: {
							...state.propertyServicesByPropertyId,
							[propertyId]: (
								state.propertyServicesByPropertyId[propertyId] ?? []
							).filter((propertyService) => propertyService.id !== serviceId),
						},
					}));
				} catch (error) {
					console.error("Failed to remove property service:", error);
					throw error;
				}
			},

			clearStore: () =>
				set({
					propertyServicesByPropertyId: {},
					propertyServicesRequest: null,
				}),
		}),
		{ name: "property-services" },
	),
);
