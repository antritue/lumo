"use client";

import {
	CircleCheck,
	CircleDashed,
	Clock,
	type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { TourAnchorId } from "@/components/dashboard/tour/store";
import { useTourAnchor } from "@/components/dashboard/tour/use-tour-anchor";
import { cn, formatCurrency } from "@/lib/utils";
import type { OverviewSummary } from "./types";

type CardId = "collected" | "pending" | "not-recorded";

type CardStyles = { iconBg: string; iconClass: string; valueClass: string };

const cardStyles: Record<CardId, CardStyles> = {
	collected: {
		iconBg: "bg-green-500/10",
		iconClass: "text-green-600",
		valueClass: "text-green-700",
	},
	pending: {
		iconBg: "bg-amber-500/10",
		iconClass: "text-amber-600",
		valueClass: "text-amber-700",
	},
	"not-recorded": {
		iconBg: "bg-muted",
		iconClass: "text-muted-foreground",
		valueClass: "text-foreground",
	},
};

interface SummaryCardData {
	id: CardId;
	icon: LucideIcon;
	label: string;
	value: string;
	subtitle: string | null;
	tourAnchor?: TourAnchorId;
}

interface SummaryCardProps {
	card: SummaryCardData;
	styles: CardStyles;
}

function SummaryCard({ card, styles }: SummaryCardProps) {
	const tourAnchor = useTourAnchor<HTMLDivElement>(card.tourAnchor, {
		inset: true,
	});

	return (
		<div
			{...tourAnchor.props(
				"flex items-start gap-3 px-4 py-3.5 sm:px-5 sm:py-4",
			)}
		>
			<span
				className={cn(
					"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
					styles.iconBg,
				)}
			>
				<card.icon className={cn("h-4 w-4", styles.iconClass)} />
			</span>
			<div className="min-w-0 flex-1">
				<div className="flex items-baseline justify-between gap-3 sm:block">
					<p className="text-sm font-medium text-foreground/80">{card.label}</p>
					<p
						className={cn(
							"text-lg font-semibold tracking-tight tabular-nums sm:mt-1 sm:text-xl",
							styles.valueClass,
						)}
					>
						{card.value}
					</p>
				</div>
				{card.subtitle && (
					<p className="mt-0.5 text-xs text-muted-foreground sm:mt-1 sm:text-sm">
						{card.subtitle}
					</p>
				)}
			</div>
		</div>
	);
}

interface SummaryCardsProps {
	summary: OverviewSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
	const t = useTranslations("app.overview");
	const summaryAnchor = useTourAnchor<HTMLDivElement>("overview-summary");

	const cards: SummaryCardData[] = [
		{
			id: "collected",
			icon: CircleCheck,
			label: t("cardCollected"),
			value: formatCurrency(summary.collected),
			subtitle: t("collectedSubtitle", {
				paid: summary.paidCount,
				total: summary.totalRooms,
			}),
		},
		{
			id: "pending",
			icon: Clock,
			label: t("cardPending"),
			value: formatCurrency(summary.pending),
			subtitle: t("pendingSubtitle", { count: summary.pendingCount }),
			tourAnchor: "overview-pending",
		},
		{
			id: "not-recorded",
			icon: CircleDashed,
			label: t("cardNotRecorded"),
			value: t("notRecordedValue", { count: summary.notRecordedCount }),
			subtitle: t("notRecordedHint"),
		},
	];

	return (
		<div
			{...summaryAnchor.props(
				"overflow-hidden rounded-2xl border border-border bg-card",
			)}
		>
			<div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
				{cards.map((card) => (
					<SummaryCard key={card.id} card={card} styles={cardStyles[card.id]} />
				))}
			</div>
		</div>
	);
}
