"use client";

import { ChevronDown, ChevronRight, Home } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn, formatCurrency } from "@/lib/utils";
import { RoomStatusRow } from "./room-status-row";
import type { OverviewProperty } from "./types";

interface PropertyGroupProps {
	property: OverviewProperty;
	vacantRoomIds: ReadonlySet<string>;
}

export function PropertyGroup({ property, vacantRoomIds }: PropertyGroupProps) {
	const t = useTranslations("app.overview");
	const [isExpanded, setIsExpanded] = useState(true);

	const toggleExpand = () => setIsExpanded((prev) => !prev);

	const isFullyPaid = property.paidCount === property.rooms.length;

	const totalCollected = property.rooms.reduce(
		(sum, room) => sum + (room.payment?.status === "paid" ? room.total : 0),
		0,
	);

	const paidCount = t("paidCount", {
		paid: property.paidCount,
		total: property.rooms.length,
	});

	const paidBadgeClassName = cn(
		"inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium shrink-0",
		isFullyPaid
			? "border-green-500/30 bg-green-500/10 text-green-600"
			: "border-amber-500/30 bg-amber-500/10 text-amber-600",
	);

	return (
		<div className="overflow-hidden rounded-2xl border border-border bg-card">
			<button
				type="button"
				onClick={toggleExpand}
				aria-expanded={isExpanded}
				aria-label={
					isExpanded
						? t("collapseAria", { name: property.name })
						: t("expandAria", { name: property.name })
				}
				className="grid w-full grid-cols-[auto_auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-3.5 text-left cursor-pointer bg-transparent border-0 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:grid-cols-[auto_auto_auto_1fr_auto] sm:gap-y-0"
			>
				{isExpanded ? (
					<ChevronDown className="col-start-1 row-start-1 h-4 w-4 shrink-0 text-muted-foreground" />
				) : (
					<ChevronRight className="col-start-1 row-start-1 h-4 w-4 shrink-0 text-muted-foreground" />
				)}
				<div
					className={cn(
						"col-start-2 row-start-1 flex h-8 w-8 items-center justify-center rounded-lg shrink-0",
						isFullyPaid ? "bg-green-500/10" : "bg-amber-500/10",
					)}
				>
					<Home
						className={cn(
							"h-4 w-4",
							isFullyPaid ? "text-green-600" : "text-amber-600",
						)}
					/>
				</div>
				<span className="col-start-3 row-start-1 min-w-0 font-semibold text-sm text-foreground break-words">
					{property.name}
				</span>
				<span
					className={cn(
						paidBadgeClassName,
						"col-start-1 col-span-2 row-start-2 justify-self-start sm:col-span-1 sm:col-start-4 sm:row-start-1",
					)}
				>
					{paidCount}
				</span>
				<div className="col-start-3 row-start-2 justify-self-end text-right sm:col-start-5 sm:row-start-1">
					<p className="text-sm font-semibold text-foreground tabular-nums">
						{formatCurrency(totalCollected)}
					</p>
					<p className="text-xs text-muted-foreground">{t("collectedLabel")}</p>
				</div>
			</button>
			{isExpanded && (
				<div className="divide-y divide-border/60 border-t border-border">
					{property.rooms.map((room) => (
						<RoomStatusRow
							key={room.id}
							room={room}
							isVacant={vacantRoomIds.has(room.id)}
						/>
					))}
				</div>
			)}
		</div>
	);
}
