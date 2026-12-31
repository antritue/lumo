"use client";

import { ChevronRight, DoorOpen, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { formatCurrency } from "@/lib/utils";
import type { Room } from "./types";
import { VacantBadge } from "./vacancy-badge";

interface RoomDetailHeaderProps {
	room: Room;
	isVacant: boolean;
	onEdit: () => void;
	onDelete: () => void;
}

export function RoomDetailHeader({
	room,
	isVacant,
	onEdit,
	onDelete,
}: RoomDetailHeaderProps) {
	const t = useTranslations("app");
	const searchParams = useSearchParams();
	const from = searchParams.get("from");
	const backHref =
		from === "overview"
			? "/dashboard/overview"
			: `/dashboard/properties?propertyId=${encodeURIComponent(room.propertyId)}`;
	const backLabel =
		from === "overview"
			? t("rooms.backToOverview")
			: t("rooms.backToProperties");

	return (
		<div className="space-y-6">
			<Link
				href={backHref}
				className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
			>
				<ChevronRight className="h-4 w-4 rotate-180" />
				{backLabel}
			</Link>

			<div className="flex items-start justify-between gap-4">
				<div className="flex items-center gap-4 min-w-0">
					<div className="flex items-center justify-center rounded-xl bg-secondary p-3 shrink-0">
						<DoorOpen className="h-6 w-6 text-muted-foreground" />
					</div>
					<div className="min-w-0">
						<div className="flex items-center gap-2 min-w-0">
							<h2 className="text-lg font-semibold text-balance break-words sm:text-xl">
								{room.name}
							</h2>
							{isVacant && <VacantBadge />}
						</div>
						{room.monthlyRent && (
							<p className="text-sm text-muted-foreground mt-0.5">
								{formatCurrency(room.monthlyRent)}
							</p>
						)}
					</div>
				</div>

				<div className="flex items-center gap-1 shrink-0">
					<button
						type="button"
						onClick={onEdit}
						className="flex items-center justify-center h-9 w-9 rounded-full hover:bg-muted transition-colors cursor-pointer"
						aria-label={t("rooms.edit")}
					>
						<Pencil className="h-4 w-4 text-muted-foreground" />
					</button>
					<button
						type="button"
						onClick={onDelete}
						className="flex items-center justify-center h-9 w-9 rounded-full hover:bg-muted transition-colors cursor-pointer"
						aria-label={t("rooms.delete")}
					>
						<Trash2 className="h-4 w-4 text-destructive" />
					</button>
				</div>
			</div>
		</div>
	);
}
