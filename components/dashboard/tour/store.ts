import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { PaymentRecord } from "@/components/dashboard/rent-payments/types";
import { DEMO_ROOM_IDS } from "@/lib/constants";
import { getCurrentPeriod } from "@/lib/utils";

export type TourAnchorId =
	| "overview-summary"
	| "overview-status"
	| "overview-pending"
	| "overview-room-103"
	| "nav-properties"
	| "property-tabs"
	| "property-services"
	| "property-room-103"
	| "room-services"
	| "room-add-payment";

export type TourStepKey =
	| "overview"
	| "overviewStatus"
	| "overviewNav"
	| "propertyTabs"
	| "propertyServices"
	| "propertyRoom"
	| "room"
	| "roomPayment"
	| "payment"
	| "done";

interface TourStep {
	key: TourStepKey;
	path: string;
	anchors: TourAnchorId[];
	advanceOn?: TourAnchorId;
}

const OVERVIEW_PATH = "/dashboard/overview";
const PROPERTIES_PATH = "/dashboard/properties";
const TOUR_ROOM_PATH = `/dashboard/rooms/${DEMO_ROOM_IDS.room103}`;

const TOUR_SECTIONS: TourStep[][] = [
	[
		{
			key: "overview",
			path: OVERVIEW_PATH,
			anchors: ["overview-summary"],
		},
		{
			key: "overviewStatus",
			path: OVERVIEW_PATH,
			anchors: ["overview-status"],
		},
		{
			key: "overviewNav",
			path: OVERVIEW_PATH,
			anchors: ["nav-properties"],
			advanceOn: "nav-properties",
		},
	],
	[
		{
			key: "propertyTabs",
			path: PROPERTIES_PATH,
			anchors: ["property-tabs"],
		},
		{
			key: "propertyServices",
			path: PROPERTIES_PATH,
			anchors: ["property-services"],
		},
		{
			key: "propertyRoom",
			path: PROPERTIES_PATH,
			anchors: ["property-room-103"],
			advanceOn: "property-room-103",
		},
	],
	[
		{
			key: "room",
			path: TOUR_ROOM_PATH,
			anchors: ["room-services"],
		},
		{
			key: "roomPayment",
			path: TOUR_ROOM_PATH,
			anchors: ["room-add-payment"],
			advanceOn: "room-add-payment",
		},
	],
	[
		{
			key: "payment",
			path: TOUR_ROOM_PATH,
			anchors: [],
		},
	],
	[
		{
			key: "done",
			path: OVERVIEW_PATH,
			anchors: ["overview-pending", "overview-room-103"],
		},
	],
];

const TOUR_STEPS = TOUR_SECTIONS.flat();

export function getTourStepIndex(key: TourStepKey): number {
	return TOUR_STEPS.findIndex((step) => step.key === key);
}

export function getTourStep(index: number): TourStep {
	const stepIndex = Math.min(Math.max(index, 0), TOUR_STEPS.length - 1);
	return TOUR_STEPS[stepIndex];
}

export function isLastTourStep(stepIndex: number): boolean {
	return stepIndex >= TOUR_STEPS.length - 1;
}

export function getTourProgress(stepIndex: number) {
	const step = getTourStep(stepIndex);
	const sectionIndex = TOUR_SECTIONS.findIndex((section) =>
		section.includes(step),
	);
	const section = TOUR_SECTIONS[sectionIndex];
	return {
		currentSection: sectionIndex + 1,
		totalSections: TOUR_SECTIONS.length,
		currentStep: section.indexOf(step) + 1,
		stepKeys: section.map((item) => item.key),
	};
}

export function getOverviewRoomAnchor(
	roomId: string,
): TourAnchorId | undefined {
	return roomId === DEMO_ROOM_IDS.room103 ? "overview-room-103" : undefined;
}

export function getOverviewStatusAnchor(
	roomId: string,
	hasPayment: boolean,
): TourAnchorId | undefined {
	return roomId === DEMO_ROOM_IDS.room102 && hasPayment
		? "overview-status"
		: undefined;
}

export function getPropertyRoomAnchor(
	roomId: string,
): TourAnchorId | undefined {
	return roomId === DEMO_ROOM_IDS.room103 ? "property-room-103" : undefined;
}

export function hasTourRoomPaymentThisMonth(
	rentPayments: PaymentRecord[],
): boolean {
	const period = getCurrentPeriod();
	return rentPayments.some(
		(payment) =>
			payment.roomId === DEMO_ROOM_IDS.room103 && payment.period === period,
	);
}

type TourStatus = "idle" | "active" | "dismissed";

interface TourState {
	status: TourStatus;
	stepIndex: number;
	start: () => void;
	next: () => void;
	previous: () => void;
	skip: () => void;
	clearStore: () => void;
}

export const useTourStore = create<TourState>()(
	devtools(
		(set) => ({
			status: "idle",
			stepIndex: 0,
			start: () => set({ status: "active", stepIndex: 0 }),
			next: () =>
				set((state) => {
					if (isLastTourStep(state.stepIndex)) {
						return { status: "dismissed" };
					}
					return { stepIndex: state.stepIndex + 1 };
				}),
			previous: () =>
				set((state) => {
					if (state.stepIndex <= 0) return state;
					return { stepIndex: state.stepIndex - 1 };
				}),
			skip: () => set({ status: "dismissed" }),
			clearStore: () => set({ status: "idle", stepIndex: 0 }),
		}),
		{ name: "tour" },
	),
);

export function useTourActive(): boolean {
	return useTourStore((state) => state.status === "active");
}
