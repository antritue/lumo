"use client";

import { DoorOpen, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { getPropertyRoomAnchor } from "@/components/dashboard/tour/store";
import { useTourAdvance } from "@/components/dashboard/tour/use-tour-advance";
import { useTourAnchor } from "@/components/dashboard/tour/use-tour-anchor";
import { ErrorState } from "@/components/shared/error-state";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { getNextRoomNumber } from "@/lib/rooms";
import {
	isScopedRequestFailed,
	isScopedRequestLoading,
} from "@/lib/store/request-state";
import { formatCurrency } from "@/lib/utils";
import { PrepaidBillingDialog } from "../billing/prepaid-billing-dialog";
import { DeleteRoomDialog } from "../rooms/delete-room-dialog";
import { RoomLimitReachedError, useRoomsStore } from "../rooms/store";
import type { Room } from "../rooms/types";
import { UpsertRoomDialog } from "../rooms/upsert-room-dialog";
import { VacantBadge } from "../rooms/vacancy-badge";
import { useTenantsStore } from "../tenants/store";

interface PropertyRoomRowProps {
	room: Room;
	isVacant: boolean;
	onEdit: () => void;
	onDelete: () => void;
}

function PropertyRoomRow({
	room,
	isVacant,
	onEdit,
	onDelete,
}: PropertyRoomRowProps) {
	const t = useTranslations("app.properties");
	const tourAnchorId = getPropertyRoomAnchor(room.id);
	const tourAnchor = useTourAnchor<HTMLDivElement>(tourAnchorId);
	const advanceTour = useTourAdvance(tourAnchorId);

	return (
		<div
			{...tourAnchor.props(
				"flex items-center gap-3 px-3.5 py-3 rounded-xl bg-card border border-border",
			)}
		>
			<Link
				href={`/dashboard/rooms/${room.id}?from=properties`}
				onClick={advanceTour}
				className="flex items-center gap-3 flex-1 min-w-0 rounded-lg -mx-1.5 -my-1.5 px-1.5 py-1.5 hover:bg-muted/50 transition-colors"
			>
				<div className="hidden items-center justify-center rounded-lg bg-secondary p-2 shrink-0 sm:flex">
					<DoorOpen className="h-4 w-4 text-muted-foreground" />
				</div>
				<div className="flex flex-1 min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2.5">
					<p className="text-sm font-medium truncate">{room.name}</p>
					{isVacant && <VacantBadge />}
				</div>
				{room.monthlyRent ? (
					<p className="text-sm font-semibold shrink-0 whitespace-nowrap text-foreground tabular-nums">
						{formatCurrency(room.monthlyRent)}
					</p>
				) : (
					<p className="text-sm shrink-0 text-muted-foreground">—</p>
				)}
			</Link>
			<Popover>
				<PopoverTrigger className="flex items-center justify-center h-7 w-7 rounded-md hover:bg-muted transition-colors cursor-pointer shrink-0">
					<MoreHorizontal className="h-4 w-4" />
				</PopoverTrigger>
				<PopoverContent align="end" className="w-36 p-1.5">
					<div className="flex flex-col gap-0.5">
						<button
							type="button"
							onClick={onEdit}
							className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg hover:bg-muted transition-colors cursor-pointer text-left"
						>
							<Pencil className="h-3.5 w-3.5" />
							{t("edit")}
						</button>
						<button
							type="button"
							onClick={onDelete}
							className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg hover:bg-muted hover:text-destructive transition-colors cursor-pointer text-left"
						>
							<Trash2 className="h-3.5 w-3.5" />
							{t("delete")}
						</button>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	);
}

interface PropertyDetailRoomsProps {
	propertyId: string;
}

export function PropertyDetailRooms({ propertyId }: PropertyDetailRoomsProps) {
	const rt = useTranslations("app.rooms");
	const rooms = useRoomsStore((state) => state.rooms);
	const propertyRoomsRequest = useRoomsStore(
		(state) => state.propertyRoomsRequest,
	);
	const isRoomsLoading = isScopedRequestLoading(
		propertyRoomsRequest,
		propertyId,
	);
	const isRoomsFetchFailed = isScopedRequestFailed(
		propertyRoomsRequest,
		propertyId,
	);
	const fetchRoomsByPropertyId = useRoomsStore(
		(state) => state.fetchRoomsByPropertyId,
	);
	const createRoom = useRoomsStore((state) => state.createRoom);
	const createRooms = useRoomsStore((state) => state.createRooms);
	const updateRoom = useRoomsStore((state) => state.updateRoom);
	const deleteRoom = useRoomsStore((state) => state.deleteRoom);

	const tenants = useTenantsStore((state) => state.tenants);
	const tenantsStatus = useTenantsStore((state) => state.tenantsStatus);
	const fetchTenants = useTenantsStore((state) => state.fetchTenants);

	const propertyRooms = useMemo(
		() => rooms.filter((r) => r.propertyId === propertyId),
		[rooms, propertyId],
	);

	const vacantRoomIds = new Set<string>();
	if (tenantsStatus === "loaded") {
		const occupied = new Set(tenants.map((tenant) => tenant.roomId));
		for (const room of propertyRooms) {
			if (!occupied.has(room.id)) vacantRoomIds.add(room.id);
		}
	}

	const roomCount = propertyRooms.length;
	const nextRoomNumber = getNextRoomNumber(
		propertyRooms.map((room) => room.name),
	);

	const [upsertRoom, setUpsertRoom] = useState<"add" | Room | null>(null);
	const [deletingRoom, setDeletingRoom] = useState<Room | null>(null);
	const [upgradeOpen, setUpgradeOpen] = useState(false);

	useEffect(() => {
		void Promise.allSettled([
			fetchRoomsByPropertyId(propertyId),
			fetchTenants(),
		]);
	}, [propertyId, fetchRoomsByPropertyId, fetchTenants]);

	const handleUpsertRoom = async (
		id: string | null,
		name: string,
		monthlyRent: number | null,
		notes: string | null,
	) => {
		if (id) {
			await updateRoom(id, name, monthlyRent, notes);
		} else {
			try {
				await createRoom(propertyId, name, monthlyRent, notes);
			} catch (error) {
				if (error instanceof RoomLimitReachedError) {
					setUpsertRoom(null);
					setUpgradeOpen(true);
					return;
				}
				throw error;
			}
		}
		setUpsertRoom(null);
	};

	const handleDeleteRoom = async (id: string) => {
		await deleteRoom(id);
		setDeletingRoom(null);
	};

	const handleBulkCreateRooms = async (
		count: number,
		monthlyRent: number | null,
	) => {
		try {
			await createRooms(propertyId, count, monthlyRent);
		} catch (error) {
			if (error instanceof RoomLimitReachedError) {
				setUpsertRoom(null);
				setUpgradeOpen(true);
				return;
			}
			throw error;
		}
		setUpsertRoom(null);
	};

	const handleRetry = () => {
		fetchRoomsByPropertyId(propertyId);
	};

	return (
		<div id="property-rooms" className="min-w-0 space-y-3 scroll-mt-20">
			<div className="sticky top-16 z-10 flex items-center gap-3 bg-card py-1">
				<h3 className="text-sm font-medium text-foreground">{rt("title")}</h3>
				<div className="flex items-center justify-center rounded-full bg-primary h-5 px-2 text-xs font-medium text-primary-foreground">
					{roomCount}
				</div>
				<div className="flex-1" />
				<button
					type="button"
					onClick={() => setUpsertRoom("add")}
					className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
					aria-label={rt("addButton")}
				>
					<Plus className="h-4 w-4" />
				</button>
			</div>

			{isRoomsLoading && (
				<div className="space-y-2">
					{["r-sk-0", "r-sk-1", "r-sk-2"].map((key) => (
						<div key={key} className="flex items-center gap-3 px-3.5 py-3">
							<Skeleton className="h-8 w-8 rounded-lg" />
							<Skeleton className="flex-1 h-4" />
							<Skeleton className="h-4 w-16" />
						</div>
					))}
				</div>
			)}

			{isRoomsFetchFailed && !isRoomsLoading && (
				<ErrorState onRetry={handleRetry} />
			)}

			{!isRoomsLoading && !isRoomsFetchFailed && (
				<>
					{propertyRooms.length > 0 && (
						<div className="space-y-1">
							{propertyRooms.map((room) => (
								<PropertyRoomRow
									key={room.id}
									room={room}
									isVacant={vacantRoomIds.has(room.id)}
									onEdit={() => setUpsertRoom(room)}
									onDelete={() => setDeletingRoom(room)}
								/>
							))}
						</div>
					)}

					{propertyRooms.length === 0 && (
						<div className="flex flex-col items-center justify-center py-12 rounded-xl border border-border bg-card">
							<div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary mb-4">
								<DoorOpen className="h-6 w-6 text-muted-foreground" />
							</div>
							<p className="text-sm font-medium text-foreground mb-1">
								{rt("emptyTitle")}
							</p>
							<p className="text-sm text-muted-foreground">
								{rt("emptySubtitle")}
							</p>
						</div>
					)}
				</>
			)}

			<UpsertRoomDialog
				mode={typeof upsertRoom === "string" ? "add" : "edit"}
				room={
					upsertRoom && typeof upsertRoom === "object" ? upsertRoom : undefined
				}
				open={upsertRoom !== null}
				onOpenChange={(open) => !open && setUpsertRoom(null)}
				onSave={handleUpsertRoom}
				nextRoomNumber={nextRoomNumber}
				onSaveBulk={handleBulkCreateRooms}
			/>

			<DeleteRoomDialog
				room={deletingRoom}
				open={!!deletingRoom}
				onOpenChange={(open) => !open && setDeletingRoom(null)}
				onDelete={handleDeleteRoom}
			/>

			<PrepaidBillingDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />
		</div>
	);
}
