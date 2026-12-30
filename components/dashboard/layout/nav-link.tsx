"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useTourAdvance } from "@/components/dashboard/tour/use-tour-advance";
import { useTourAnchor } from "@/components/dashboard/tour/use-tour-anchor";
import type { NavItem } from "./nav-config";

interface NavLinkProps {
	item: NavItem;
	className: string;
	ariaLabel?: string;
	children: ReactNode;
}

export function NavLink({
	item,
	className,
	ariaLabel,
	children,
}: NavLinkProps) {
	const tourAnchor = useTourAnchor<HTMLAnchorElement>(item.tourAnchor);
	const advanceTour = useTourAdvance(item.tourAnchor);

	return (
		<Link
			{...tourAnchor.props(className)}
			href={item.href}
			aria-label={ariaLabel}
			onClick={advanceTour}
		>
			{children}
		</Link>
	);
}
