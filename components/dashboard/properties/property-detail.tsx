"use client";

import { ChevronRight, Home, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useRoomsStore } from "../rooms/store";
import { PropertyDetailRooms } from "./property-detail-rooms";
import { PropertyDetailServices } from "./property-detail-services";
import { usePropertyServicesStore } from "./property-services-store";
import type { Property, PropertyService } from "./types";

const EMPTY_SERVICES: PropertyService[] = [];

interface PropertyDetailProps {
	property: Property;
	onEdit: (property: Property) => void;
	onDelete: (property: Property) => void;
	onBack?: () => void;
	className?: string;
}

export function PropertyDetail({
	property,
	onEdit,
	onDelete,
	onBack,
	className,
}: PropertyDetailProps) {
	const t = useTranslations("app");
	const rooms = useRoomsStore((state) => state.rooms);
	const propertyServices = usePropertyServicesStore(
		(state) =>
			state.propertyServicesByPropertyId[property.id] ?? EMPTY_SERVICES,
	);
	const fetchPropertyServices = usePropertyServicesStore(
		(state) => state.fetchPropertyServices,
	);

	const roomCount = useMemo(
		() => rooms.filter((r) => r.propertyId === property.id).length,
		[rooms, property.id],
	);
	const serviceCount = propertyServices.length;

	useEffect(() => {
		fetchPropertyServices(property.id);
	}, [property.id, fetchPropertyServices]);

	return (
		<div
			className={cn(
				"flex flex-col flex-1 min-h-0 bg-card p-4 space-y-6 sm:p-6 sm:space-y-8",
				className,
			)}
		>
			<div className="space-y-3 sm:space-y-4">
				{onBack && (
					<button
						type="button"
						onClick={onBack}
						className="lg:hidden inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
					>
						<ChevronRight className="h-4 w-4 rotate-180" />
						{t("properties.backToProperties")}
					</button>
				)}
				<div className="flex items-center gap-3 sm:gap-4">
					<div className="hidden items-center justify-center rounded-xl bg-secondary p-3 shrink-0 sm:flex">
						<Home className="h-6 w-6 text-muted-foreground" />
					</div>
					<div className="min-w-0 flex-1">
						<h2 className="text-lg font-semibold text-balance break-words sm:text-xl">
							{property.name}
						</h2>
						<p className="text-sm text-muted-foreground mt-0.5">
							{t("rooms.count", { count: roomCount })}
							{" · "}
							{t("propertyServices.count", { count: serviceCount })}
						</p>
					</div>
					<div className="flex items-center gap-0.5 shrink-0 sm:gap-1">
						<button
							type="button"
							onClick={() => onEdit(property)}
							className="flex items-center justify-center h-8 w-8 rounded-full hover:bg-muted transition-colors cursor-pointer sm:h-9 sm:w-9"
							aria-label={t("properties.edit")}
						>
							<Pencil className="h-4 w-4 text-muted-foreground" />
						</button>
						<button
							type="button"
							onClick={() => onDelete(property)}
							className="flex items-center justify-center h-8 w-8 rounded-full hover:bg-muted transition-colors cursor-pointer sm:h-9 sm:w-9"
							aria-label={t("properties.delete")}
						>
							<Trash2 className="h-4 w-4 text-destructive" />
						</button>
					</div>
				</div>
			</div>

			<PropertyDetailServices propertyId={property.id} />

			<PropertyDetailRooms propertyId={property.id} />
		</div>
	);
}
