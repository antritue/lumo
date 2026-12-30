import { useAuthStore } from "@/components/dashboard/auth/store";
import { useOverviewStore } from "@/components/dashboard/overview/store";
import { usePropertyServicesStore } from "@/components/dashboard/properties/property-services-store";
import { usePropertiesStore } from "@/components/dashboard/properties/store";
import type {
	Property,
	PropertyService,
} from "@/components/dashboard/properties/types";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import type {
	PaymentRecord,
	ServiceCharge,
} from "@/components/dashboard/rent-payments/types";
import { useRoomServicesStore } from "@/components/dashboard/rooms/room-services-store";
import { useRoomsStore } from "@/components/dashboard/rooms/store";
import type {
	EffectiveRoomService,
	Room,
} from "@/components/dashboard/rooms/types";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import type { Tenant } from "@/components/dashboard/tenants/types";
import { DEMO_ROOM_IDS, type Locale } from "./constants";
import { formatYearMonth, getCurrentPeriod } from "./utils";

interface DemoSeed {
	period: string;
	properties: Property[];
	propertyServicesByPropertyId: Record<string, PropertyService[]>;
	rooms: Room[];
	rentPayments: PaymentRecord[];
	serviceChargesByPaymentId: Record<string, ServiceCharge[]>;
	roomServicesByRoomId: Record<string, EffectiveRoomService[]>;
	roomPropertyMap: Record<string, string>;
	tenants: Tenant[];
}

function getPreviousPeriod(period: string): string {
	const [year, month] = period.split("-").map(Number);
	return month === 1
		? formatYearMonth(year - 1, 12)
		: formatYearMonth(year, month - 1);
}

interface SeedTexts {
	propAName: string;
	propBName: string;
	roomNames: [string, string, string, string, string];
	roomNotes: [string, string, string, string, string];
	electricity: string;
	water: string;
	wifi: string;
	cleaning: string;
	parking: string;
	vehicle: string;
	kwh: string;
	m3: string;
	tenantNotes: [string, string];
}

interface SeedAmounts {
	rents: [number, number, number, number, number];
	elecUnitA: number;
	waterUnitA: number;
	netFlatA: number;
	cleanFlatA: number;
	parkUnitA: number;
	elecUnitB: number;
	waterUnitB: number;
	netFlatB: number;
	cleanFlatB: number;
	pay101ElecUsage: number;
	pay101WaterUsage: number;
	pay101ParkUsage: number;
	pay102ElecUsage: number;
	pay102WaterUsage: number;
	pay201ElecUsage: number;
	pay201WaterUsage: number;
	pay202ElecUsage: number;
	pay202WaterUsage: number;
}

const EN_TEXTS: SeedTexts = {
	propAName: "Vinhomes Central Park",
	propBName: "Masteri Thao Dien",
	roomNames: ["Room 101", "Room 102", "Room 103", "Room 201", "Room 202"],
	roomNotes: [
		"Corner room, large window",
		"Quiet room near the garden",
		"Newly renovated",
		"Balcony with city view",
		"Top floor, extra storage",
	],
	electricity: "Electricity",
	water: "Water",
	wifi: "WiFi",
	cleaning: "Cleaning",
	parking: "Parking",
	vehicle: "vehicle",
	kwh: "kWh",
	m3: "m³",
	tenantNotes: ["Lease renewed in June", "Moved out last month"],
};

const VI_TEXTS: SeedTexts = {
	propAName: "Vinhomes Central Park",
	propBName: "Masteri Thảo Điền",
	roomNames: ["P.101", "P.102", "P.103", "P.201", "P.202"],
	roomNotes: [
		"Phòng góc, cửa sổ lớn",
		"Phòng yên tĩnh gần vườn",
		"Mới sửa sang",
		"Ban công view thành phố",
		"Tầng cao, có kho riêng",
	],
	electricity: "Điện",
	water: "Nước",
	wifi: "WiFi",
	cleaning: "Vệ sinh",
	parking: "Giữ xe",
	vehicle: "xe",
	kwh: "kWh",
	m3: "m³",
	tenantNotes: ["Đã gia hạn hợp đồng tháng 6", "Đã chuyển đi tháng trước"],
};

const VND_AMOUNTS: SeedAmounts = {
	rents: [12000000, 16000000, 25000000, 11000000, 15000000],
	elecUnitA: 3500,
	waterUnitA: 25000,
	netFlatA: 150000,
	cleanFlatA: 150000,
	parkUnitA: 100000,
	elecUnitB: 4000,
	waterUnitB: 25000,
	netFlatB: 150000,
	cleanFlatB: 200000,
	pay101ElecUsage: 100,
	pay101WaterUsage: 10,
	pay101ParkUsage: 1,
	pay102ElecUsage: 100,
	pay102WaterUsage: 14,
	pay201ElecUsage: 100,
	pay201WaterUsage: 10,
	pay202ElecUsage: 100,
	pay202WaterUsage: 10,
};

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

function buildTopology(period: string, t: SeedTexts, a: SeedAmounts): DemoSeed {
	const previousPeriod = getPreviousPeriod(period);

	const properties: Property[] = [
		{ id: "demo-prop-a", userId: "", name: t.propAName },
		{ id: "demo-prop-b", userId: "", name: t.propBName },
	];

	const propertyServicesByPropertyId: Record<string, PropertyService[]> = {
		"demo-prop-a": [
			{
				id: "demo-svc-elec-a",
				propertyId: "demo-prop-a",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				pricingType: "variable",
				flatAmount: null,
				isMetered: true,
				unitPrice: a.elecUnitA,
			},
			{
				id: "demo-svc-water-a",
				propertyId: "demo-prop-a",
				serviceName: t.water,
				unitLabel: t.m3,
				pricingType: "variable",
				flatAmount: null,
				isMetered: true,
				unitPrice: a.waterUnitA,
			},
			{
				id: "demo-svc-net-a",
				propertyId: "demo-prop-a",
				serviceName: t.wifi,
				unitLabel: null,
				pricingType: "flat",
				flatAmount: a.netFlatA,
				unitPrice: null,
			},
			{
				id: "demo-svc-clean-a",
				propertyId: "demo-prop-a",
				serviceName: t.cleaning,
				unitLabel: null,
				pricingType: "flat",
				flatAmount: a.cleanFlatA,
				unitPrice: null,
			},
			{
				id: "demo-svc-park-a",
				propertyId: "demo-prop-a",
				serviceName: t.parking,
				unitLabel: t.vehicle,
				pricingType: "variable",
				flatAmount: null,
				isMetered: false,
				unitPrice: a.parkUnitA,
			},
		],
		"demo-prop-b": [
			{
				id: "demo-svc-elec-b",
				propertyId: "demo-prop-b",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				pricingType: "variable",
				flatAmount: null,
				isMetered: true,
				unitPrice: a.elecUnitB,
			},
			{
				id: "demo-svc-water-b",
				propertyId: "demo-prop-b",
				serviceName: t.water,
				unitLabel: t.m3,
				pricingType: "variable",
				flatAmount: null,
				isMetered: true,
				unitPrice: a.waterUnitB,
			},
			{
				id: "demo-svc-net-b",
				propertyId: "demo-prop-b",
				serviceName: t.wifi,
				unitLabel: null,
				pricingType: "flat",
				flatAmount: a.netFlatB,
				unitPrice: null,
			},
			{
				id: "demo-svc-clean-b",
				propertyId: "demo-prop-b",
				serviceName: t.cleaning,
				unitLabel: null,
				pricingType: "flat",
				flatAmount: a.cleanFlatB,
				unitPrice: null,
			},
		],
	};

	const rooms: Room[] = [
		{
			id: DEMO_ROOM_IDS.room101,
			propertyId: "demo-prop-a",
			name: t.roomNames[0],
			monthlyRent: a.rents[0],
			notes: t.roomNotes[0],
		},
		{
			id: DEMO_ROOM_IDS.room102,
			propertyId: "demo-prop-a",
			name: t.roomNames[1],
			monthlyRent: a.rents[1],
			notes: t.roomNotes[1],
		},
		{
			id: DEMO_ROOM_IDS.room103,
			propertyId: "demo-prop-a",
			name: t.roomNames[2],
			monthlyRent: a.rents[2],
			notes: t.roomNotes[2],
		},
		{
			id: DEMO_ROOM_IDS.room201,
			propertyId: "demo-prop-b",
			name: t.roomNames[3],
			monthlyRent: a.rents[3],
			notes: t.roomNotes[3],
		},
		{
			id: DEMO_ROOM_IDS.room202,
			propertyId: "demo-prop-b",
			name: t.roomNames[4],
			monthlyRent: a.rents[4],
			notes: t.roomNotes[4],
		},
	];

	const rentPayments: PaymentRecord[] = [
		{
			id: "demo-pay-101",
			roomId: DEMO_ROOM_IDS.room101,
			period,
			rentAmount: a.rents[0],
			status: "paid",
			payerTenantId: "demo-tenant-1",
			payerName: "Anh Nguyen",
		},
		{
			id: "demo-pay-102",
			roomId: DEMO_ROOM_IDS.room102,
			period,
			rentAmount: a.rents[1],
			status: "pending",
			payerTenantId: "demo-tenant-2",
			payerName: "Binh Le",
		},
		{
			id: "demo-pay-201",
			roomId: DEMO_ROOM_IDS.room201,
			period,
			rentAmount: a.rents[3],
			status: "paid",
			payerTenantId: "demo-tenant-3",
			payerName: "Minh Ngo",
		},
		{
			id: "demo-pay-202",
			roomId: DEMO_ROOM_IDS.room202,
			period,
			rentAmount: a.rents[4],
			status: "pending",
			payerTenantId: null,
			payerName: null,
		},
		{
			id: "demo-pay-103-prev",
			roomId: DEMO_ROOM_IDS.room103,
			period: previousPeriod,
			rentAmount: a.rents[2],
			status: "paid",
			payerTenantId: null,
			payerName: null,
		},
	];

	interface VariableChargeInput {
		serviceId: string;
		serviceName: string;
		unitLabel: string;
		unitPrice: number;
		usage: number;
		previousReading: number;
	}

	interface FlatChargeInput {
		serviceId: string;
		serviceName: string;
		flatAmount: number;
	}

	interface CountedChargeInput {
		serviceId: string;
		serviceName: string;
		unitLabel: string;
		unitPrice: number;
		usage: number;
	}

	const variable = ({
		serviceId,
		serviceName,
		unitLabel,
		unitPrice,
		usage,
		previousReading,
	}: VariableChargeInput): ServiceCharge => ({
		serviceId,
		serviceName,
		pricingType: "variable",
		unitLabel,
		unitPrice,
		flatAmount: null,
		usage,
		isMetered: true,
		previousReading,
		currentReading: previousReading + usage,
		total: round2(usage * unitPrice),
	});

	const flat = ({
		serviceId,
		serviceName,
		flatAmount,
	}: FlatChargeInput): ServiceCharge => ({
		serviceId,
		serviceName,
		pricingType: "flat",
		unitLabel: null,
		unitPrice: null,
		flatAmount,
		usage: null,
		total: flatAmount,
	});

	const counted = ({
		serviceId,
		serviceName,
		unitLabel,
		unitPrice,
		usage,
	}: CountedChargeInput): ServiceCharge => ({
		serviceId,
		serviceName,
		pricingType: "variable",
		unitLabel,
		unitPrice,
		flatAmount: null,
		usage,
		isMetered: false,
		previousReading: null,
		currentReading: null,
		total: round2(usage * unitPrice),
	});

	const serviceChargesByPaymentId: Record<string, ServiceCharge[]> = {
		"demo-pay-101": [
			variable({
				serviceId: "demo-svc-elec-a",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				unitPrice: a.elecUnitA,
				usage: a.pay101ElecUsage,
				previousReading: 0,
			}),
			variable({
				serviceId: "demo-svc-water-a",
				serviceName: t.water,
				unitLabel: t.m3,
				unitPrice: a.waterUnitA,
				usage: a.pay101WaterUsage,
				previousReading: 100,
			}),
			flat({
				serviceId: "demo-svc-net-a",
				serviceName: t.wifi,
				flatAmount: a.netFlatA,
			}),
			flat({
				serviceId: "demo-svc-clean-a",
				serviceName: t.cleaning,
				flatAmount: a.cleanFlatA,
			}),
			counted({
				serviceId: "demo-svc-park-a",
				serviceName: t.parking,
				unitLabel: t.vehicle,
				unitPrice: a.parkUnitA,
				usage: a.pay101ParkUsage,
			}),
		],
		"demo-pay-102": [
			variable({
				serviceId: "demo-svc-elec-a",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				unitPrice: a.elecUnitA,
				usage: a.pay102ElecUsage,
				previousReading: 200,
			}),
			variable({
				serviceId: "demo-svc-water-a",
				serviceName: t.water,
				unitLabel: t.m3,
				unitPrice: a.waterUnitA,
				usage: a.pay102WaterUsage,
				previousReading: 300,
			}),
			flat({
				serviceId: "demo-svc-net-a",
				serviceName: t.wifi,
				flatAmount: a.netFlatA,
			}),
			flat({
				serviceId: "demo-svc-clean-a",
				serviceName: t.cleaning,
				flatAmount: a.cleanFlatA,
			}),
		],
		"demo-pay-201": [
			variable({
				serviceId: "demo-svc-elec-b",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				unitPrice: a.elecUnitB,
				usage: a.pay201ElecUsage,
				previousReading: 400,
			}),
			variable({
				serviceId: "demo-svc-water-b",
				serviceName: t.water,
				unitLabel: t.m3,
				unitPrice: a.waterUnitB,
				usage: a.pay201WaterUsage,
				previousReading: 500,
			}),
			flat({
				serviceId: "demo-svc-net-b",
				serviceName: t.wifi,
				flatAmount: a.netFlatB,
			}),
			flat({
				serviceId: "demo-svc-clean-b",
				serviceName: t.cleaning,
				flatAmount: a.cleanFlatB,
			}),
		],
		"demo-pay-202": [
			variable({
				serviceId: "demo-svc-elec-b",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				unitPrice: a.elecUnitB,
				usage: a.pay202ElecUsage,
				previousReading: 600,
			}),
			variable({
				serviceId: "demo-svc-water-b",
				serviceName: t.water,
				unitLabel: t.m3,
				unitPrice: a.waterUnitB,
				usage: a.pay202WaterUsage,
				previousReading: 700,
			}),
			flat({
				serviceId: "demo-svc-net-b",
				serviceName: t.wifi,
				flatAmount: a.netFlatB,
			}),
			flat({
				serviceId: "demo-svc-clean-b",
				serviceName: t.cleaning,
				flatAmount: a.cleanFlatB,
			}),
		],
		// Room 103's previous payment: its current readings (300 kWh, 50 m3)
		// become the prefilled previous readings of the tour's payment step.
		"demo-pay-103-prev": [
			variable({
				serviceId: "demo-svc-elec-a",
				serviceName: t.electricity,
				unitLabel: t.kwh,
				unitPrice: a.elecUnitA,
				usage: 100,
				previousReading: 200,
			}),
			variable({
				serviceId: "demo-svc-water-a",
				serviceName: t.water,
				unitLabel: t.m3,
				unitPrice: a.waterUnitA,
				usage: 10,
				previousReading: 40,
			}),
			flat({
				serviceId: "demo-svc-net-a",
				serviceName: t.wifi,
				flatAmount: a.netFlatA,
			}),
			flat({
				serviceId: "demo-svc-clean-a",
				serviceName: t.cleaning,
				flatAmount: a.cleanFlatA,
			}),
			counted({
				serviceId: "demo-svc-park-a",
				serviceName: t.parking,
				unitLabel: t.vehicle,
				unitPrice: a.parkUnitA,
				usage: 1,
			}),
		],
	};

	const inherited = (svc: PropertyService): EffectiveRoomService => ({
		propertyServiceId: svc.id,
		serviceName: svc.serviceName,
		unitLabel: svc.unitLabel,
		pricingType: svc.pricingType,
		flatAmount: svc.flatAmount,
		unitPrice: svc.unitPrice,
		isMetered: svc.isMetered ?? false,
		isEnabled: true,
		isOverridden: false,
	});

	const servicesA = propertyServicesByPropertyId["demo-prop-a"];
	const servicesB = propertyServicesByPropertyId["demo-prop-b"];

	const roomServicesByRoomId: Record<string, EffectiveRoomService[]> = {
		[DEMO_ROOM_IDS.room101]: servicesA.map(inherited),
		// Demo override: parking disabled for room 102
		[DEMO_ROOM_IDS.room102]: servicesA.map((svc) =>
			svc.id === "demo-svc-park-a"
				? { ...inherited(svc), isEnabled: false, isOverridden: true }
				: inherited(svc),
		),
		[DEMO_ROOM_IDS.room103]: servicesA.map(inherited),
		[DEMO_ROOM_IDS.room201]: servicesB.map(inherited),
		[DEMO_ROOM_IDS.room202]: servicesB.map(inherited),
	};

	const roomPropertyMap: Record<string, string> = {
		[DEMO_ROOM_IDS.room101]: "demo-prop-a",
		[DEMO_ROOM_IDS.room102]: "demo-prop-a",
		[DEMO_ROOM_IDS.room103]: "demo-prop-a",
		[DEMO_ROOM_IDS.room201]: "demo-prop-b",
		[DEMO_ROOM_IDS.room202]: "demo-prop-b",
	};

	// Three occupied rooms and two free rooms, so the room picker,
	// assignment, deactivation, and the Inactive tab can all be exercised.
	const tenants: Tenant[] = [
		{
			id: "demo-tenant-1",
			userId: "",
			roomId: DEMO_ROOM_IDS.room101,
			fullName: "Anh Nguyen",
			phone: "0901 234 567",
			email: "anh@example.com",
			notes: t.tenantNotes[0],
		},
		{
			id: "demo-tenant-2",
			userId: "",
			roomId: DEMO_ROOM_IDS.room102,
			fullName: "Binh Le",
			phone: "0912 345 678",
			email: null,
			notes: null,
		},
		{
			id: "demo-tenant-3",
			userId: "",
			roomId: DEMO_ROOM_IDS.room201,
			fullName: "Minh Ngo",
			phone: null,
			email: "minh@example.com",
			notes: null,
		},
		{
			id: "demo-tenant-4",
			userId: "",
			roomId: null,
			fullName: "Lan Pham",
			phone: "0944 123 456",
			email: "lan@example.com",
			notes: t.tenantNotes[1],
		},
		{
			id: "demo-tenant-5",
			userId: "",
			roomId: null,
			fullName: "Huy Tran",
			phone: null,
			email: null,
			notes: null,
		},
	];

	return {
		period,
		properties,
		propertyServicesByPropertyId,
		rooms,
		rentPayments,
		serviceChargesByPaymentId,
		roomServicesByRoomId,
		roomPropertyMap,
		tenants,
	};
}

export function buildDemoSeedEn(period: string): DemoSeed {
	return buildTopology(period, EN_TEXTS, VND_AMOUNTS);
}

export function buildDemoSeedVi(period: string): DemoSeed {
	return buildTopology(period, VI_TEXTS, VND_AMOUNTS);
}

export function buildDemoSeed(period: string, locale: Locale = "en"): DemoSeed {
	return locale === "vi" ? buildDemoSeedVi(period) : buildDemoSeedEn(period);
}

export function isDemoSeeded(): boolean {
	const { properties } = usePropertiesStore.getState();
	const { rooms } = useRoomsStore.getState();
	return properties.length > 0 && rooms.length > 0;
}

let seededLocale: Locale | null = null;

export function seedDemoStores(
	locale: Locale = "en",
	{ reseed = false }: { reseed?: boolean } = {},
): void {
	const user = useAuthStore.getState().user;
	if (user) return;
	if (!reseed && isDemoSeeded() && seededLocale === locale) return;

	const seed = buildDemoSeed(getCurrentPeriod(), locale);

	usePropertiesStore.setState({
		properties: seed.properties,
		propertiesStatus: "idle",
	});
	usePropertyServicesStore.setState({
		propertyServicesByPropertyId: seed.propertyServicesByPropertyId,
		propertyServicesRequest: null,
	});
	useRoomsStore.setState({
		rooms: seed.rooms,
		allRoomsStatus: "idle",
		propertyRoomsRequest: null,
		roomRequest: null,
	});
	useRentPaymentsStore.setState({
		rentPayments: seed.rentPayments,
		serviceChargesByPaymentId: seed.serviceChargesByPaymentId,
		paymentsRequest: null,
		chargesRequest: null,
	});
	useRoomServicesStore.setState({
		roomServicesByRoomId: seed.roomServicesByRoomId,
		roomPropertyMap: seed.roomPropertyMap,
		roomServicesRequest: null,
	});
	useTenantsStore.setState({
		tenants: seed.tenants,
		tenantsStatus: "loaded",
		tenantRequest: null,
	});

	seededLocale = locale;

	const overview = useOverviewStore.getState();
	if (overview.hasOverviewFetched && overview.period) {
		void overview.fetchOverview(overview.period);
	}
}
