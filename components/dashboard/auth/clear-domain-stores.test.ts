import { describe, expect, it } from "vitest";
import { usePropertiesStore } from "@/components/dashboard/properties/store";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import { useRoomsStore } from "@/components/dashboard/rooms/store";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { clearAllDomainStores } from "./clear-domain-stores";
import { useAuthStore } from "./store";

describe("clearAllDomainStores", () => {
	it("clears every domain store", () => {
		usePropertiesStore.setState({
			properties: [{ id: "1", userId: "123", name: "P1" }],
			propertiesStatus: "loaded",
		});
		useRoomsStore.setState({
			rooms: [
				{
					id: "1",
					propertyId: "1",
					name: "R1",
					monthlyRent: 1000,
					notes: null,
				},
			],
		});
		useTenantsStore.setState({
			tenants: [
				{
					id: "1",
					userId: "123",
					roomId: "1",
					fullName: "Anh Nguyen",
					phone: null,
					email: null,
					notes: null,
				},
			],
		});
		useRentPaymentsStore.setState({
			rentPayments: [
				{
					id: "1",
					roomId: "1",
					period: "2025-03",
					rentAmount: 1000,
					status: "pending",
					payerTenantId: null,
					payerName: null,
				},
			],
		});

		useTourStore.setState({
			status: "dismissed",
			stepIndex: getTourStepIndex("room"),
		});

		clearAllDomainStores();

		expect(useTourStore.getState().status).toBe("idle");
		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
		expect(useAuthStore.getState().user).toBeNull();
		expect(useAuthStore.getState().isAuthBannerDismissed).toBe(false);
		expect(usePropertiesStore.getState().properties).toEqual([]);
		expect(usePropertiesStore.getState().propertiesStatus).toBe("idle");
		expect(useRoomsStore.getState().rooms).toEqual([]);
		expect(useTenantsStore.getState().tenants).toEqual([]);
		expect(useRentPaymentsStore.getState().rentPayments).toEqual([]);
	});
});
