"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Property } from "@/components/dashboard/properties/types";
import type { Room } from "@/components/dashboard/rooms/types";

export type TenantRoomSource =
	| {
			type: "picker";
			rooms: Room[];
			properties: Property[];
			occupiedRoomIds: Set<string>;
	  }
	| { type: "fixed"; room: Room };

interface TenantRoomFieldProps {
	source: TenantRoomSource;
	value: string;
	onChange: (roomId: string) => void;
	currentRoomId?: string | null;
	disabled?: boolean;
}

export function TenantRoomField({
	source,
	value,
	onChange,
	currentRoomId,
	disabled = false,
}: TenantRoomFieldProps) {
	const t = useTranslations("app.tenants");

	if (source.type === "fixed") {
		return (
			<dl className="space-y-2">
				<dt className="text-sm font-medium">{t("form.room")}</dt>
				<dd className="flex h-12 items-center rounded-xl border border-border bg-secondary px-3 text-base">
					{source.room.name}
				</dd>
			</dl>
		);
	}

	const selectableRooms = source.rooms.filter(
		(room) => !source.occupiedRoomIds.has(room.id) || room.id === currentRoomId,
	);
	const roomGroups = source.properties
		.map((property) => ({
			property,
			rooms: selectableRooms.filter((room) => room.propertyId === property.id),
		}))
		.filter((group) => group.rooms.length > 0);
	const helper =
		source.rooms.length === 0
			? t("form.roomHelperEmpty")
			: selectableRooms.length === 0
				? t("form.roomHelperFull")
				: t("form.roomHelper");

	return (
		<div className="space-y-2">
			<label htmlFor="tenantRoom" className="text-sm font-medium">
				{t("form.room")}
				<span className="ml-1 font-normal text-muted-foreground">
					({t("form.optional")})
				</span>
			</label>
			<select
				id="tenantRoom"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				disabled={disabled}
				className="flex h-12 w-full rounded-xl border border-border bg-background px-3 text-base ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-default disabled:opacity-50"
			>
				<option value="">{t("form.roomPlaceholder")}</option>
				{roomGroups.map((group) => (
					<optgroup key={group.property.id} label={group.property.name}>
						{group.rooms.map((room) => (
							<option key={room.id} value={room.id}>
								{room.name}
							</option>
						))}
					</optgroup>
				))}
			</select>
			<p className="flex gap-1.5 text-xs leading-relaxed text-foreground/80">
				<Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
				{helper}
			</p>
		</div>
	);
}
