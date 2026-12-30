import { useBillingStore } from "@/components/dashboard/billing/store";
import { useOverviewStore } from "@/components/dashboard/overview/store";
import { usePropertyServicesStore } from "@/components/dashboard/properties/property-services-store";
import { usePropertiesStore } from "@/components/dashboard/properties/store";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import { useRoomServicesStore } from "@/components/dashboard/rooms/room-services-store";
import { useRoomsStore } from "@/components/dashboard/rooms/store";
import { useSettingsStore } from "@/components/dashboard/settings/store";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { useTourStore } from "@/components/dashboard/tour/store";
import { useAuthStore } from "./store";

type ClearableStore = {
	getState: () => { clearStore: () => void };
};

const domainStores: ClearableStore[] = [
	useAuthStore,
	usePropertiesStore,
	usePropertyServicesStore,
	useRoomsStore,
	useRoomServicesStore,
	useTenantsStore,
	useRentPaymentsStore,
	useOverviewStore,
	useBillingStore,
	useSettingsStore,
	useTourStore,
];

export function clearAllDomainStores() {
	for (const store of domainStores) {
		store.getState().clearStore();
	}
}
