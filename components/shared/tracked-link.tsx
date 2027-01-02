"use client";

import Link from "next/link";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type AnalyticsProperty, track } from "@/lib/analytics";

interface TrackedLinkProps extends ComponentPropsWithoutRef<typeof Link> {
	event: string;
	eventData?: Record<string, AnalyticsProperty>;
}

export const TrackedLink = forwardRef<HTMLAnchorElement, TrackedLinkProps>(
	({ event, eventData, onClick, ...props }, ref) => (
		<Link
			ref={ref}
			{...props}
			onClick={(e) => {
				track(event, eventData);
				onClick?.(e);
			}}
		/>
	),
);

TrackedLink.displayName = "TrackedLink";
