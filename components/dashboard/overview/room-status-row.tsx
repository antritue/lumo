"use client";

import { DoorOpen } from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { VacantBadge } from "../rooms/vacancy-badge";
import { NotRecordedBadge, StatusBadge } from "./status-badge";
import type { OverviewRoom } from "./types";

interface RoomStatusRowProps {
	room: OverviewRoom;
	isVacant: boolean;
}

export function RoomStatusRow({ room, isVacant }: RoomStatusRowProps) {
	const payment = room.payment;

	return (
		<Link
			href={`/dashboard/rooms/${room.id}?from=overview`}
			className="block transition-colors hover:bg-muted/40"
		>
			<div className="flex items-center gap-3 px-4 py-3">
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/50 shrink-0">
					<DoorOpen className="h-4 w-4 text-muted-foreground" />
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
					<span className="font-medium text-sm text-foreground break-words">
						{room.name}
					</span>
					<div className="flex flex-wrap items-center gap-1.5">
						{isVacant && <VacantBadge />}
						{payment ? <StatusBadge payment={payment} /> : <NotRecordedBadge />}
					</div>
				</div>
				<p className="text-sm font-semibold text-foreground shrink-0 tabular-nums">
					{formatCurrency(payment ? room.total : (room.monthlyRent ?? 0))}
				</p>
			</div>
		</Link>
	);
}
