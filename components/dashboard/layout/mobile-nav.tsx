"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { isPathActive, navItems } from "./nav-config";
import { NavLink } from "./nav-link";

export function MobileNav() {
	const pathname = usePathname();
	const t = useTranslations("app.sidebar");

	return (
		<nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/50 bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60 md:hidden">
			<div className="flex px-2">
				{navItems.map((item) => {
					const isActive = isPathActive(pathname ?? "", item);
					const label = t(item.shortLabelKey ?? item.labelKey);
					return (
						<NavLink
							key={item.href}
							item={item}
							ariaLabel={t(item.labelKey)}
							className={cn(
								"flex h-16 flex-1 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 transition-colors",
								isActive
									? "text-primary"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							<item.icon className="h-5 w-5 shrink-0" />
							<span
								aria-hidden
								className="max-w-full truncate text-[11px] font-medium leading-none"
							>
								{label}
							</span>
						</NavLink>
					);
				})}
			</div>
		</nav>
	);
}
