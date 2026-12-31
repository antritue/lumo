"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { DeletePropertyDialog } from "./delete-property-dialog";
import { PropertyDetail } from "./property-detail";
import { getPropertyTabId, PropertyTabBar } from "./property-tab-bar";
import { usePropertiesStore } from "./store";
import type { Property } from "./types";
import { UpsertPropertyDialog } from "./upsert-property-dialog";

export function PropertyList() {
	const t = useTranslations("app.properties");
	const properties = usePropertiesStore((state) => state.properties);
	const createProperty = usePropertiesStore((state) => state.createProperty);
	const updateProperty = usePropertiesStore((state) => state.updateProperty);
	const deleteProperty = usePropertiesStore((state) => state.deleteProperty);
	const searchParams = useSearchParams();
	const requestedPropertyId = searchParams.get("propertyId");

	const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
		requestedPropertyId,
	);
	const [isAdding, setIsAdding] = useState(false);
	const [editingProperty, setEditingProperty] = useState<Property | null>(null);
	const [deletingProperty, setDeletingProperty] = useState<Property | null>(
		null,
	);
	const [query, setQuery] = useState("");
	const [searchOpen, setSearchOpen] = useState(false);

	const filteredProperties = useMemo(
		() =>
			properties.filter((property) =>
				property.name.toLowerCase().includes(query.trim().toLowerCase()),
			),
		[properties, query],
	);
	const activeProperty =
		filteredProperties.find((property) => property.id === selectedPropertyId) ??
		filteredProperties[0] ??
		null;

	useEffect(() => {
		const selectionExists =
			selectedPropertyId !== null &&
			properties.some((property) => property.id === selectedPropertyId);
		if (!selectionExists) {
			setSelectedPropertyId(properties[0]?.id ?? null);
		}
	}, [properties, selectedPropertyId]);

	const closeSearch = () => {
		setSearchOpen(false);
		setQuery("");
	};

	const handleSave = async (id: string | null, name: string) => {
		if (id) {
			await updateProperty(id, name);
		} else {
			await createProperty(name);
		}
	};

	return (
		<>
			<div className="space-y-3 pt-3 sm:pt-4">
				<PropertyTabBar
					visibleProperties={filteredProperties}
					activeProperty={activeProperty}
					query={query}
					searchOpen={searchOpen}
					onQueryChange={setQuery}
					onSearchOpenChange={setSearchOpen}
					onSelect={(property) => setSelectedPropertyId(property.id)}
					onAdd={() => setIsAdding(true)}
				/>

				{activeProperty ? (
					<div
						role="tabpanel"
						id="property-panel"
						aria-labelledby={getPropertyTabId(activeProperty.id)}
					>
						<PropertyDetail
							property={activeProperty}
							onEdit={setEditingProperty}
							onDelete={setDeletingProperty}
						/>
					</div>
				) : (
					<div className="flex flex-col items-center gap-3 rounded-xl bg-card p-8 text-center text-sm text-muted-foreground">
						<p>{t("noMatches")}</p>
						{query && (
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={closeSearch}
							>
								{t("clearSearch")}
							</Button>
						)}
					</div>
				)}
			</div>

			<UpsertPropertyDialog
				mode="add"
				open={isAdding}
				onOpenChange={setIsAdding}
				onSave={handleSave}
			/>

			<UpsertPropertyDialog
				mode="edit"
				property={editingProperty ?? undefined}
				open={!!editingProperty}
				onOpenChange={(open) => !open && setEditingProperty(null)}
				onSave={handleSave}
			/>

			<DeletePropertyDialog
				property={deletingProperty}
				open={!!deletingProperty}
				onOpenChange={(open) => !open && setDeletingProperty(null)}
				onDelete={deleteProperty}
			/>
		</>
	);
}
