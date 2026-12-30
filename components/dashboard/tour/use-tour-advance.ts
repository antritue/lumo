"use client";

import { useCallback } from "react";
import { getTourStep, type TourAnchorId, useTourStore } from "./store";

export function useTourAdvance(anchor: TourAnchorId | undefined) {
	return useCallback(() => {
		if (anchor === undefined) return;
		const state = useTourStore.getState();
		if (state.status !== "active") return;
		if (getTourStep(state.stepIndex).advanceOn !== anchor) return;
		state.next();
	}, [anchor]);
}
