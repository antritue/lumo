"use client";

import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

interface DeletePropertyServiceDialogProps {
	service: { id: string; serviceName: string } | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDelete: (id: string) => Promise<void>;
}

export function DeletePropertyServiceDialog({
	service,
	open,
	onOpenChange,
	onDelete,
}: DeletePropertyServiceDialogProps) {
	const t = useTranslations("app.propertyServices");
	const tf = useTranslations("app.serviceForm");
	const sharedT = useTranslations("app.shared.dialog");

	if (!service) return null;

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deleteTitle")}
			message={t("deleteMessage", { name: service.serviceName })}
			confirmLabel={t("deleteConfirm")}
			pendingLabel={sharedT("deleting")}
			cancelLabel={tf("cancel")}
			onConfirm={() => onDelete(service.id)}
			errorTitle={t("errors.delete.title")}
			errorDescription={t("errors.delete.description")}
		/>
	);
}
