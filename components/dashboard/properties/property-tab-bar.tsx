"use client";

import { ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
	type KeyboardEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { useTourAnchor } from "@/components/dashboard/tour/use-tour-anchor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Property } from "./types";

export function getPropertyTabId(propertyId: string) {
	return `property-tab-${propertyId}`;
}

interface PropertyTabBarProps {
	visibleProperties: Property[];
	activeProperty: Property | null;
	query: string;
	searchOpen: boolean;
	onQueryChange: (query: string) => void;
	onSearchOpenChange: (open: boolean) => void;
	onSelect: (property: Property) => void;
	onAdd: () => void;
}

export function PropertyTabBar({
	visibleProperties,
	activeProperty,
	query,
	searchOpen,
	onQueryChange,
	onSearchOpenChange,
	onSelect,
	onAdd,
}: PropertyTabBarProps) {
	const t = useTranslations("app.properties");
	const tourAnchor = useTourAnchor<HTMLDivElement>("property-tabs");
	const [tabOverflow, setTabOverflow] = useState({
		canScrollLeft: false,
		canScrollRight: false,
	});
	const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const tabListRef = useRef<HTMLDivElement>(null);
	const searchInputRef = useRef<HTMLInputElement>(null);
	const searchButtonRef = useRef<HTMLButtonElement>(null);
	const wasSearchOpenRef = useRef(false);

	const updateTabOverflow = useCallback(() => {
		const tabList = tabListRef.current;
		if (!tabList) return;
		const canScrollLeft = tabList.scrollLeft > 1;
		const canScrollRight =
			tabList.scrollLeft + tabList.clientWidth < tabList.scrollWidth - 1;
		setTabOverflow((prev) =>
			prev.canScrollLeft === canScrollLeft &&
			prev.canScrollRight === canScrollRight
				? prev
				: { canScrollLeft, canScrollRight },
		);
	}, []);

	useEffect(() => {
		if (searchOpen) searchInputRef.current?.focus();
		else if (wasSearchOpenRef.current) searchButtonRef.current?.focus();
		wasSearchOpenRef.current = searchOpen;
	}, [searchOpen]);

	useEffect(() => {
		const tabList = tabListRef.current;
		if (!tabList) return;
		if (visibleProperties.length > 0) tabList.scrollLeft = 0;
		updateTabOverflow();
		tabList.addEventListener("scroll", updateTabOverflow, { passive: true });
		const resizeObserver = new ResizeObserver(updateTabOverflow);
		resizeObserver.observe(tabList);
		return () => {
			tabList.removeEventListener("scroll", updateTabOverflow);
			resizeObserver.disconnect();
		};
	}, [updateTabOverflow, visibleProperties]);

	const closeSearch = () => {
		onSearchOpenChange(false);
		onQueryChange("");
	};

	const scrollTabs = (direction: "left" | "right") => {
		const tabList = tabListRef.current;
		if (!tabList) return;
		const offset = direction === "left" ? -1 : 1;
		tabList.scrollBy({
			left: offset * tabList.clientWidth * 0.7,
			behavior: "smooth",
		});
	};

	const handleTabKeyDown = (
		event: KeyboardEvent<HTMLButtonElement>,
		index: number,
	) => {
		const lastIndex = visibleProperties.length - 1;
		let nextIndex: number | null = null;
		if (event.key === "ArrowRight")
			nextIndex = index === lastIndex ? 0 : index + 1;
		if (event.key === "ArrowLeft")
			nextIndex = index === 0 ? lastIndex : index - 1;
		if (event.key === "Home") nextIndex = 0;
		if (event.key === "End") nextIndex = lastIndex;
		if (nextIndex === null) return;
		event.preventDefault();
		onSelect(visibleProperties[nextIndex]);
		const nextTab = tabButtonRefs.current[nextIndex];
		nextTab?.focus();
		nextTab?.scrollIntoView({
			block: "nearest",
			inline: "nearest",
			behavior: "smooth",
		});
	};

	return (
		<div {...tourAnchor.props("flex items-center gap-1.5 sm:gap-2 rounded-xl")}>
			{searchOpen ? (
				<div className="relative w-36 shrink-0 sm:w-56">
					<Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						ref={searchInputRef}
						type="search"
						value={query}
						onChange={(event) => onQueryChange(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Escape") closeSearch();
						}}
						placeholder={t("searchPlaceholder")}
						aria-label={t("searchPlaceholder")}
						className="h-9 rounded-full border-border bg-card ps-9 pe-8 text-sm [&::-webkit-search-cancel-button]:hidden"
					/>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onClick={closeSearch}
						aria-label={t("closeSearch")}
						className="absolute end-1 top-1/2 size-7 -translate-y-1/2 text-muted-foreground hover:bg-secondary hover:text-foreground [&_svg]:size-3.5"
					>
						<X />
					</Button>
				</div>
			) : (
				<Button
					ref={searchButtonRef}
					type="button"
					variant="ghost"
					size="icon"
					onClick={() => onSearchOpenChange(true)}
					aria-label={t("searchPlaceholder")}
					className="size-9 shrink-0 text-muted-foreground hover:bg-secondary hover:text-foreground"
				>
					<Search />
				</Button>
			)}

			{tabOverflow.canScrollLeft && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={() => scrollTabs("left")}
					aria-label={t("scrollTabsLeft")}
					className="size-8 shrink-0 text-muted-foreground hover:bg-secondary hover:text-foreground"
				>
					<ChevronLeft />
				</Button>
			)}

			<div
				ref={tabListRef}
				role="tablist"
				aria-label={t("listTitle")}
				className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-safe:scroll-smooth"
			>
				{visibleProperties.map((property, index) => (
					<button
						key={property.id}
						ref={(button) => {
							tabButtonRefs.current[index] = button;
						}}
						type="button"
						role="tab"
						id={getPropertyTabId(property.id)}
						aria-selected={activeProperty?.id === property.id}
						aria-controls="property-panel"
						tabIndex={activeProperty?.id === property.id ? 0 : -1}
						title={property.name}
						onClick={() => onSelect(property)}
						onKeyDown={(event) => handleTabKeyDown(event, index)}
						className="max-w-48 shrink-0 cursor-pointer truncate rounded-lg border border-transparent px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground aria-selected:border-primary/60 aria-selected:bg-primary/15 aria-selected:font-semibold aria-selected:text-primary-strong sm:max-w-56"
					>
						{property.name}
					</button>
				))}
			</div>

			{tabOverflow.canScrollRight && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={() => scrollTabs("right")}
					aria-label={t("scrollTabsRight")}
					className="size-8 shrink-0 text-muted-foreground hover:bg-secondary hover:text-foreground"
				>
					<ChevronRight />
				</Button>
			)}

			<Button
				type="button"
				size="icon"
				onClick={onAdd}
				aria-label={t("addButton")}
				className="size-9 shrink-0"
			>
				<Plus />
			</Button>
		</div>
	);
}
