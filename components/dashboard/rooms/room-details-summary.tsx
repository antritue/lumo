"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { RoomTenantState } from "@/components/dashboard/tenants/utils";
import { RoomTenantRow } from "./room-tenant-row";

interface RoomDetailsSummaryProps {
	tenantState: RoomTenantState;
	notes: string | null;
	onAddTenant: () => void;
	onRemoveTenant: () => void;
	onRetryTenant: () => void;
}

const LONG_NOTE_LENGTH = 120;

export function RoomDetailsSummary({
	tenantState,
	notes,
	onAddTenant,
	onRemoveTenant,
	onRetryTenant,
}: RoomDetailsSummaryProps) {
	const t = useTranslations("app.rooms");
	const [isExpanded, setIsExpanded] = useState(false);
	const trimmedNotes = notes?.trim() ?? "";
	const hasNotes = trimmedNotes.length > 0;
	const hasLongNotes = trimmedNotes.length > LONG_NOTE_LENGTH;

	return (
		<div className="mt-4 grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1.5 border-t border-border pt-3 text-sm">
			<span className="whitespace-nowrap leading-6 text-muted-foreground">
				{t("details.tenant")}
			</span>
			<RoomTenantRow
				state={tenantState}
				onAdd={onAddTenant}
				onRemove={onRemoveTenant}
				onRetry={onRetryTenant}
			/>

			{hasNotes && (
				<>
					<span className="whitespace-nowrap text-muted-foreground">
						{t("details.note")}
					</span>
					<div className="min-w-0">
						<p
							className={`whitespace-pre-wrap break-words ${hasLongNotes && !isExpanded ? "line-clamp-2" : ""}`}
						>
							{trimmedNotes}
						</p>
						{hasLongNotes && (
							<button
								type="button"
								onClick={() => setIsExpanded((expanded) => !expanded)}
								className="mt-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
							>
								{isExpanded ? t("details.showLess") : t("details.showMore")}
							</button>
						)}
					</div>
				</>
			)}
		</div>
	);
}
