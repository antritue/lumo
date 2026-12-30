import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/components/dashboard/auth/store";
import {
	DuplicatePropertyServiceError,
	usePropertyServicesStore,
} from "./property-services-store";
import type { PropertyService } from "./types";

Object.defineProperty(global, "crypto", {
	value: {
		randomUUID: () => "test-uuid",
	},
});

const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockPropertyService = (
	overrides: Partial<PropertyService> = {},
): PropertyService => ({
	id: "test-uuid",
	propertyId: "prop-1",
	serviceName: "",
	unitLabel: null,
	pricingType: "flat",
	flatAmount: null,
	unitPrice: null,
	...overrides,
});

const authenticate = () => {
	useAuthStore.setState({ user: { id: "user-123" } as User });
};

const mockErrorConsole = () =>
	vi.spyOn(console, "error").mockImplementation(() => {});

describe("PropertyServicesStore", () => {
	beforeEach(() => {
		usePropertyServicesStore.setState({
			propertyServicesByPropertyId: {},
			propertyServicesRequest: null,
		});
		useAuthStore.setState({ user: null });
		mockFetch.mockReset();
	});

	describe("fetchPropertyServices", () => {
		it("returns early when unauthenticated", async () => {
			await usePropertyServicesStore.getState().fetchPropertyServices("prop-1");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toBeUndefined();
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("skips seeding when property already has services in the store", async () => {
			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "existing",
							serviceName: "Existing",
						}),
					],
				},
			});

			await usePropertyServicesStore.getState().fetchPropertyServices("prop-1");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(1);
			expect(propertyServicesByPropertyId["prop-1"][0].serviceName).toBe(
				"Existing",
			);
		});

		it("fetches and sets property services when authenticated", async () => {
			authenticate();

			const mockServices = [
				mockPropertyService({
					id: "ps-1",
					serviceName: "Electricity",
				}),
				mockPropertyService({
					id: "ps-2",
					serviceName: "Water",
				}),
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockServices,
			});

			await usePropertyServicesStore.getState().fetchPropertyServices("prop-1");

			const { propertyServicesByPropertyId, propertyServicesRequest } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toEqual(mockServices);
			expect(propertyServicesRequest).toBeNull();
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/properties/prop-1/services",
				expect.objectContaining({
					method: "GET",
					credentials: "include",
				}),
			);
		});

		it("stores empty property services when authenticated property has no services", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => [],
			});

			await usePropertyServicesStore.getState().fetchPropertyServices("prop-1");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(0);
			expect(mockFetch).toHaveBeenCalledTimes(1);
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/properties/prop-1/services",
				expect.objectContaining({ method: "GET" }),
			);
		});

		it("handles fetch error gracefully", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				usePropertyServicesStore.getState().fetchPropertyServices("prop-1"),
			).rejects.toThrow("Failed to fetch property services");

			const { propertyServicesRequest } = usePropertyServicesStore.getState();
			expect(propertyServicesRequest).toEqual({
				id: "prop-1",
				status: "failed",
			});
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});

		it("prevents duplicate fetches when already loading", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce(new Promise(() => {}));

			usePropertyServicesStore.getState().fetchPropertyServices("prop-1");

			await usePropertyServicesStore.getState().fetchPropertyServices("prop-1");

			expect(mockFetch).toHaveBeenCalledTimes(1);
		});
	});

	describe("addPropertyService", () => {
		it("adds service locally when unauthenticated", async () => {
			await usePropertyServicesStore.getState().addPropertyService("prop-1", {
				serviceName: "New Service",
				unitLabel: "units",
				pricingType: "variable",
				flatAmount: null,
				unitPrice: 50,
			});

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			const services = propertyServicesByPropertyId["prop-1"];
			expect(services).toHaveLength(1);
			expect(services[0].serviceName).toBe("New Service");
			expect(services[0].unitLabel).toBe("units");
			expect(services[0].pricingType).toBe("variable");
			expect(services[0].unitPrice).toBe(50);
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("stores isMetered on added service", async () => {
			authenticate();
			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => ({
					id: "svc-1",
					propertyId: "prop-1",
					serviceName: "Electricity",
					unitLabel: "kWh",
					pricingType: "variable",
					flatAmount: null,
					unitPrice: 3500,
					isMetered: true,
				}),
			});

			await usePropertyServicesStore.getState().addPropertyService("prop-1", {
				serviceName: "Electricity",
				unitLabel: "kWh",
				pricingType: "variable",
				flatAmount: null,
				unitPrice: 3500,
				isMetered: true,
			});

			const services =
				usePropertyServicesStore.getState().propertyServicesByPropertyId[
					"prop-1"
				];
			expect(services[0].isMetered).toBe(true);
		});

		it("calls API and updates state when authenticated", async () => {
			authenticate();

			const created = mockPropertyService({
				id: "server-id",
				propertyId: "prop-1",
				serviceName: "Test",
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => created,
			});

			await usePropertyServicesStore.getState().addPropertyService("prop-1", {
				serviceName: "Test",
				unitLabel: null,
				pricingType: "flat",
				flatAmount: null,
				unitPrice: null,
			});

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(1);
			expect(propertyServicesByPropertyId["prop-1"][0]).toEqual(created);

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/properties/prop-1/services",
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify({
						serviceName: "Test",
						unitLabel: null,
						pricingType: "flat",
						flatAmount: null,
						unitPrice: null,
					}),
					credentials: "include",
				}),
			);
		});

		it("does not add duplicate id", async () => {
			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "existing",
						}),
					],
				},
			});

			await usePropertyServicesStore.getState().addPropertyService("prop-1", {
				serviceName: "Dup",
				unitLabel: null,
				pricingType: "flat",
				flatAmount: null,
				unitPrice: null,
			});

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(2);
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("maps a 409 to DuplicatePropertyServiceError when authenticated", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false, status: 409 });

			await expect(
				usePropertyServicesStore.getState().addPropertyService("prop-1", {
					serviceName: "WiFi",
					unitLabel: null,
					pricingType: "flat",
					flatAmount: null,
					unitPrice: null,
				}),
			).rejects.toBeInstanceOf(DuplicatePropertyServiceError);
		});

		it("throws DuplicatePropertyServiceError locally when name already exists", async () => {
			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "existing",
							serviceName: "WiFi",
						}),
					],
				},
			});

			await expect(
				usePropertyServicesStore.getState().addPropertyService("prop-1", {
					serviceName: "WiFi",
					unitLabel: null,
					pricingType: "flat",
					flatAmount: null,
					unitPrice: null,
				}),
			).rejects.toBeInstanceOf(DuplicatePropertyServiceError);
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("handles API error gracefully", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				usePropertyServicesStore.getState().addPropertyService("prop-1", {
					serviceName: "Fail",
					unitLabel: null,
					pricingType: "flat",
					flatAmount: null,
					unitPrice: null,
				}),
			).rejects.toThrow("Failed to add property service");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toBeUndefined();
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("updatePropertyService", () => {
		it("updates service locally when unauthenticated", async () => {
			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "1",
							serviceName: "Original",
						}),
						mockPropertyService({
							id: "2",
							serviceName: "Second",
						}),
					],
				},
			});

			await usePropertyServicesStore
				.getState()
				.updatePropertyService("prop-1", "1", {
					serviceName: "Updated",
				});

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"][0].serviceName).toBe(
				"Updated",
			);
			expect(propertyServicesByPropertyId["prop-1"][1].serviceName).toBe(
				"Second",
			);
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("calls API and updates state when authenticated", async () => {
			authenticate();

			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "1",
							propertyId: "prop-1",
							serviceName: "Original",
						}),
					],
				},
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					id: "1",
					serviceName: "Updated",
				}),
			});

			await usePropertyServicesStore
				.getState()
				.updatePropertyService("prop-1", "1", {
					serviceName: "Updated",
				});

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"][0].serviceName).toBe(
				"Updated",
			);

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/properties/prop-1/services/1",
				expect.objectContaining({
					method: "PATCH",
					body: JSON.stringify({ serviceName: "Updated" }),
					credentials: "include",
				}),
			);
		});

		it("maps a 409 to DuplicatePropertyServiceError when authenticated", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false, status: 409 });

			await expect(
				usePropertyServicesStore
					.getState()
					.updatePropertyService("prop-1", "1", {
						serviceName: "WiFi",
					}),
			).rejects.toBeInstanceOf(DuplicatePropertyServiceError);
		});

		it("handles API error gracefully", async () => {
			authenticate();

			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "1",
							propertyId: "prop-1",
							serviceName: "Original",
						}),
					],
				},
			});

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				usePropertyServicesStore
					.getState()
					.updatePropertyService("prop-1", "1", {
						serviceName: "Updated",
					}),
			).rejects.toThrow("Failed to update property service");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"][0].serviceName).toBe(
				"Original",
			);
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("deletePropertyService", () => {
		it("removes service locally when unauthenticated", async () => {
			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "1",
						}),
						mockPropertyService({
							id: "2",
						}),
					],
				},
			});

			await usePropertyServicesStore
				.getState()
				.deletePropertyService("prop-1", "2");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(1);
			expect(propertyServicesByPropertyId["prop-1"][0].id).toBe("1");
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("calls API and updates state when authenticated", async () => {
			authenticate();

			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "1",
							propertyId: "prop-1",
						}),
						mockPropertyService({
							id: "2",
							propertyId: "prop-1",
						}),
					],
				},
			});

			mockFetch.mockResolvedValueOnce({ ok: true, status: 204 });

			await usePropertyServicesStore
				.getState()
				.deletePropertyService("prop-1", "2");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(1);
			expect(propertyServicesByPropertyId["prop-1"][0].id).toBe("1");

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/properties/prop-1/services/2",
				expect.objectContaining({
					method: "DELETE",
					credentials: "include",
				}),
			);
		});

		it("handles API error gracefully", async () => {
			authenticate();

			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [
						mockPropertyService({
							id: "1",
							propertyId: "prop-1",
						}),
					],
				},
			});

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				usePropertyServicesStore
					.getState()
					.deletePropertyService("prop-1", "1"),
			).rejects.toThrow("Failed to remove property service");

			const { propertyServicesByPropertyId } =
				usePropertyServicesStore.getState();
			expect(propertyServicesByPropertyId["prop-1"]).toHaveLength(1);
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("clearStore", () => {
		it("resets all store data to initial state", () => {
			usePropertyServicesStore.setState({
				propertyServicesByPropertyId: {
					"prop-1": [mockPropertyService()],
				},
				propertyServicesRequest: { id: "prop-1", status: "failed" },
			});

			usePropertyServicesStore.getState().clearStore();

			expect(
				usePropertyServicesStore.getState().propertyServicesByPropertyId,
			).toEqual({});
			expect(
				usePropertyServicesStore.getState().propertyServicesRequest,
			).toBeNull();
		});
	});
});
