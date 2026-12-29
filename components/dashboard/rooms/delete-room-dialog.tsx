"use client";

import { useTranslations } from "next-intl";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { getTenantByRoomId } from "@/components/dashboard/tenants/utils";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Room } from "./types";

interface DeleteRoomDialogProps {
	room: Room | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDelete: (id: string) => Promise<void>;
}

export function DeleteRoomDialog({
	room,
	open,
	onOpenChange,
	onDelete,
}: DeleteRoomDialogProps) {
	const t = useTranslations("app.rooms");
	const sharedT = useTranslations("app.shared.dialog");
	const assignedTenant = useTenantsStore((state) =>
		getTenantByRoomId(state.tenants, room?.id ?? null),
	);

	if (!room) return null;

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deleteTitle")}
			message={t("deleteMessage", { name: room.name })}
			warning={
				assignedTenant
					? t("deleteTenantWarning", { name: assignedTenant.fullName })
					: undefined
			}
			confirmLabel={t("deleteConfirm")}
			pendingLabel={sharedT("deleting")}
			cancelLabel={t("cancel")}
			onConfirm={() => onDelete(room.id)}
			errorTitle={t("errors.delete.title")}
			errorDescription={t("errors.delete.description")}
		/>
	);
}
