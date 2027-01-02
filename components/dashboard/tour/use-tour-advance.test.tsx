import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { getTourStepIndex, useTourStore } from "./store";
import { useTourAdvance } from "./use-tour-advance";

describe("useTourAdvance", () => {
	beforeEach(() => {
		useTourStore.getState().clearStore();
	});

	it("advances when the active step waits on the anchor", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overviewNav"),
		});
		const { result } = renderHook(() => useTourAdvance("nav-properties"));

		act(() => result.current());

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("propertyTabs"),
		);
	});

	it("does nothing on another step", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overview"),
		});
		const { result } = renderHook(() => useTourAdvance("nav-properties"));

		act(() => result.current());

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
	});

	it("does nothing once the tour is dismissed", () => {
		useTourStore.setState({
			status: "dismissed",
			stepIndex: getTourStepIndex("overviewNav"),
		});
		const { result } = renderHook(() => useTourAdvance("nav-properties"));

		act(() => result.current());

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overviewNav"),
		);
	});

	it("does nothing without an anchor, even on a step without advanceOn", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overview"),
		});
		const { result } = renderHook(() => useTourAdvance(undefined));

		act(() => result.current());

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
	});
});
