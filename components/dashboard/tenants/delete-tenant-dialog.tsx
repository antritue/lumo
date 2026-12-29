"use client";

import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Tenant } from "./types";

interface DeleteTenantDialogProps {
	tenant: Tenant | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: (id: string) => Promise<void>;
}

export function DeleteTenantDialog({
	tenant,
	open,
	onOpenChange,
	onConfirm,
}: DeleteTenantDialogProps) {
	const t = useTranslations("app.tenants");
	const sharedT = useTranslations("app.shared.dialog");

	if (!tenant) return null;

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deleteDialog.title")}
			message={
				<>
					{t.rich("deleteDialog.message", {
						name: tenant.fullName,
						strong: (chunks) => (
							<strong className="font-semibold text-foreground">
								{chunks}
							</strong>
						),
					})}
					{tenant.roomId ? ` ${t("deleteDialog.roomNote")}` : null}
				</>
			}
			confirmLabel={t("deleteDialog.confirm")}
			pendingLabel={sharedT("deleting")}
			cancelLabel={t("deleteDialog.cancel")}
			onConfirm={() => onConfirm(tenant.id)}
			errorTitle={t("errors.delete.title")}
			errorDescription={t("errors.delete.description")}
		/>
	);
}
