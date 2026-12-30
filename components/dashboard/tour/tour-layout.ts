import { type RefObject, useEffect } from "react";

const TOUR_CARD_HEIGHT_VAR = "--tour-card-height";

// Tailwind scans class names literally, so the arbitrary values below repeat
// the CSS variable that useTourCardHeight publishes.
export const TOUR_PAYMENT_DIALOG_CLASSES =
	"top-4 bottom-[calc(var(--tour-card-height,13rem)+6rem)] max-h-none translate-y-0 md:bottom-[calc(var(--tour-card-height,13rem)+2.5rem)] [&_input[data-tour-target]]:ring-2 [&_input[data-tour-target]]:ring-primary [&_input[data-tour-target]]:ring-offset-2 [&_input[data-tour-target]]:ring-offset-background";

export function useTourCardHeight(
	ref: RefObject<HTMLElement | null>,
	enabled: boolean,
) {
	useEffect(() => {
		if (!enabled) return;
		const element = ref.current;
		if (!element) return;

		const updateHeight = () => {
			const height = element.getBoundingClientRect().height;
			if (height > 0) {
				document.documentElement.style.setProperty(
					TOUR_CARD_HEIGHT_VAR,
					`${height}px`,
				);
			} else {
				document.documentElement.style.removeProperty(TOUR_CARD_HEIGHT_VAR);
			}
		};
		updateHeight();
		const observer =
			typeof ResizeObserver !== "undefined"
				? new ResizeObserver(updateHeight)
				: null;
		observer?.observe(element);

		return () => {
			observer?.disconnect();
			document.documentElement.style.removeProperty(TOUR_CARD_HEIGHT_VAR);
		};
	}, [enabled, ref]);
}
