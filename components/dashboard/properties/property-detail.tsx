"use client";

import { Home, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { useRoomsStore } from "../rooms/store";
import { PropertyDetailLayout } from "./property-detail-layout";
import { PropertyDetailRooms } from "./property-detail-rooms";
import { PropertyDetailServices } from "./property-detail-services";
import { usePropertyServicesStore } from "./property-services-store";
import type { Property, PropertyService } from "./types";

const EMPTY_SERVICES: PropertyService[] = [];

interface PropertyDetailProps {
	property: Property;
	onEdit: (property: Property) => void;
	onDelete: (property: Property) => void;
}

export function PropertyDetail({
	property,
	onEdit,
	onDelete,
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
		<PropertyDetailLayout
			header={
				<>
					<div className="flex shrink-0 items-center justify-center rounded-xl bg-secondary p-2.5 sm:p-3">
						<Home className="size-5 text-muted-foreground sm:size-6" />
					</div>
					<div className="min-w-0 flex-1">
						<h2 className="text-lg font-semibold text-balance break-words sm:text-xl">
							{property.name}
						</h2>
						<p className="mt-0.5 text-sm text-muted-foreground">
							<a
								href="#property-rooms"
								className="max-md:inline-block max-md:py-2 max-md:text-primary-strong max-md:underline underline-offset-4"
							>
								{t("rooms.count", { count: roomCount })}
							</a>
							{" · "}
							<a
								href="#property-services"
								className="max-md:inline-block max-md:py-2 max-md:text-primary-strong max-md:underline underline-offset-4"
							>
								{t("propertyServices.count", { count: serviceCount })}
							</a>
						</p>
					</div>
					<div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={() => onEdit(property)}
							className="size-8 text-muted-foreground hover:bg-muted sm:size-9"
							aria-label={t("properties.edit")}
						>
							<Pencil />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={() => onDelete(property)}
							className="size-8 text-destructive hover:bg-muted hover:text-destructive sm:size-9"
							aria-label={t("properties.delete")}
						>
							<Trash2 />
						</Button>
					</div>
				</>
			}
		>
			<PropertyDetailRooms propertyId={property.id} />

			<PropertyDetailServices propertyId={property.id} />
		</PropertyDetailLayout>
	);
}
