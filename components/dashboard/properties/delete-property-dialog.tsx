"use client";

import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Property } from "./types";

interface DeletePropertyDialogProps {
	property: Property | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDelete: (id: string) => Promise<void>;
}

export function DeletePropertyDialog({
	property,
	open,
	onOpenChange,
	onDelete,
}: DeletePropertyDialogProps) {
	const t = useTranslations("app.properties");
	const sharedT = useTranslations("app.shared.dialog");

	if (!property) return null;

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deleteTitle")}
			message={t("deleteMessage", { name: property.name })}
			confirmLabel={t("deleteConfirm")}
			pendingLabel={sharedT("deleting")}
			cancelLabel={t("cancel")}
			onConfirm={() => onDelete(property.id)}
			errorTitle={t("errors.delete.title")}
			errorDescription={t("errors.delete.description")}
		/>
	);
}
