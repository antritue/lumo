"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import {
	getTourStep,
	type TourAnchorId,
	useTourActive,
	useTourStore,
} from "./store";

const HIGHLIGHT_RING =
	"ring-2 ring-primary ring-offset-2 ring-offset-background";
const INSET_ANCHOR_RING = "ring-2 ring-inset ring-primary";

interface UseTourAnchorOptions {
	inset?: boolean;
}

export function useTourAnchor<T extends HTMLElement = HTMLElement>(
	anchor: TourAnchorId | undefined,
	{ inset = false }: UseTourAnchorOptions = {},
) {
	const active = useTourActive();
	const stepIndex = useTourStore((state) => state.stepIndex);
	const ref = useRef<T>(null);

	const step = active ? getTourStep(stepIndex) : null;
	const highlighted =
		anchor != null && (step?.anchors.includes(anchor) ?? false);
	const isPrimaryAnchor = anchor != null && step?.anchors[0] === anchor;

	useEffect(() => {
		if (!highlighted || !isPrimaryAnchor) return;
		const prefersReducedMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		ref.current?.scrollIntoView({
			behavior: prefersReducedMotion ? "auto" : "smooth",
			block: "center",
		});
	}, [highlighted, isPrimaryAnchor]);

	return {
		props: (className?: string) => ({
			ref,
			className: cn(
				className,
				highlighted && isPrimaryAnchor && "scroll-mb-64",
				highlighted && (inset ? INSET_ANCHOR_RING : HIGHLIGHT_RING),
			),
			"data-tour": active && anchor != null ? anchor : undefined,
			"data-tour-highlight": highlighted ? anchor : undefined,
		}),
	};
}
