import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_ROOM_IDS } from "@/lib/constants";
import { getCurrentPeriod } from "@/lib/utils";
import {
	getOverviewRoomAnchor,
	getOverviewStatusAnchor,
	getPropertyRoomAnchor,
	getTourProgress,
	getTourStep,
	getTourStepIndex,
	hasTourRoomPaymentThisMonth,
	isLastTourStep,
	useTourStore,
} from "./store";

describe("useTourStore", () => {
	beforeEach(() => {
		useTourStore.getState().clearStore();
	});

	it("starts idle", () => {
		expect(useTourStore.getState().status).toBe("idle");
		expect(useTourStore.getState().stepIndex).toBe(0);
	});

	it("start activates the tour at the first step", () => {
		useTourStore.setState({ stepIndex: getTourStepIndex("payment") });
		useTourStore.getState().start();
		expect(useTourStore.getState().status).toBe("active");
		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
	});

	it("next advances through steps and dismisses after the last step", () => {
		useTourStore.getState().start();
		const lastStepIndex = getTourStepIndex("done");
		for (let index = 1; index <= lastStepIndex; index += 1) {
			useTourStore.getState().next();
			expect(useTourStore.getState().stepIndex).toBe(index);
			expect(useTourStore.getState().status).toBe("active");
		}
		useTourStore.getState().next();
		expect(useTourStore.getState().status).toBe("dismissed");
	});

	it("previous moves back one step and stops at the first step", () => {
		useTourStore.getState().start();
		useTourStore.getState().next();
		useTourStore.getState().next();
		useTourStore.getState().previous();

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overviewStatus"),
		);
		expect(useTourStore.getState().status).toBe("active");

		useTourStore.getState().previous();
		useTourStore.getState().previous();

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
		expect(useTourStore.getState().status).toBe("active");
	});

	it("groups steps into sections with step progress", () => {
		const firstStepProgress = getTourProgress(getTourStepIndex("overview"));
		expect(firstStepProgress).toEqual({
			currentSection: 1,
			totalSections: 5,
			currentStep: 1,
			stepKeys: ["overview", "overviewStatus", "overviewNav"],
		});

		const paymentStepProgress = getTourProgress(getTourStepIndex("payment"));
		expect(paymentStepProgress).toEqual({
			currentSection: 4,
			totalSections: 5,
			currentStep: 1,
			stepKeys: ["payment"],
		});
	});

	it("highlights the pending card and Room 103 together on the final step", () => {
		expect(getTourStep(getTourStepIndex("done")).anchors).toEqual([
			"overview-pending",
			"overview-room-103",
		]);
	});

	it("marks only the final step as last", () => {
		expect(isLastTourStep(getTourStepIndex("done"))).toBe(true);
		expect(isLastTourStep(getTourStepIndex("payment"))).toBe(false);
	});

	it("skip dismisses the tour", () => {
		useTourStore.getState().start();
		useTourStore.getState().skip();
		expect(useTourStore.getState().status).toBe("dismissed");
	});

	it("start restarts a dismissed tour at the first step", () => {
		useTourStore.getState().start();
		useTourStore.getState().next();
		useTourStore.getState().skip();
		useTourStore.getState().start();
		expect(useTourStore.getState().status).toBe("active");
		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
	});

	it("clearStore resets state to idle", () => {
		useTourStore.getState().start();
		useTourStore.getState().next();
		useTourStore.getState().skip();
		useTourStore.getState().clearStore();
		expect(useTourStore.getState().status).toBe("idle");
		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
	});
});

describe("room tour anchors", () => {
	it("maps demo rooms to their tour anchors", () => {
		expect(getOverviewRoomAnchor(DEMO_ROOM_IDS.room103)).toBe(
			"overview-room-103",
		);
		expect(getOverviewRoomAnchor("other")).toBeUndefined();
		expect(getOverviewStatusAnchor(DEMO_ROOM_IDS.room102, true)).toBe(
			"overview-status",
		);
		expect(
			getOverviewStatusAnchor(DEMO_ROOM_IDS.room102, false),
		).toBeUndefined();
		expect(getOverviewStatusAnchor("other", true)).toBeUndefined();
		expect(getPropertyRoomAnchor(DEMO_ROOM_IDS.room103)).toBe(
			"property-room-103",
		);
		expect(getPropertyRoomAnchor("other")).toBeUndefined();
	});
});

describe("hasTourRoomPaymentThisMonth", () => {
	it("detects the demo room payment for the current period only", () => {
		const payment = {
			id: "payment-1",
			roomId: DEMO_ROOM_IDS.room103,
			period: getCurrentPeriod(),
			rentAmount: 1_500_000,
			status: "paid" as const,
			payerTenantId: null,
			payerName: null,
		};

		expect(hasTourRoomPaymentThisMonth([payment])).toBe(true);
		expect(hasTourRoomPaymentThisMonth([{ ...payment, roomId: "other" }])).toBe(
			false,
		);
		expect(
			hasTourRoomPaymentThisMonth([{ ...payment, period: "1999-01" }]),
		).toBe(false);
	});
});
