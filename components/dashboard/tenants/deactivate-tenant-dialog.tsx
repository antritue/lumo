"use client";

import { UserMinus } from "lucide-react";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Tenant } from "./types";

interface DeactivateTenantDialogProps {
	tenant: Tenant | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: (id: string) => Promise<void>;
}

export function DeactivateTenantDialog({
	tenant,
	open,
	onOpenChange,
	onConfirm,
}: DeactivateTenantDialogProps) {
	const t = useTranslations("app.tenants");
	const sharedT = useTranslations("app.shared.dialog");

	if (!tenant) return null;

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deactivateDialog.title", { name: tenant.fullName })}
			message={t("deactivateDialog.message", { name: tenant.fullName })}
			confirmLabel={t("deactivateDialog.confirm")}
			confirmVariant="default"
			icon={
				<UserMinus
					className="h-5 w-5 shrink-0 text-muted-foreground"
					aria-hidden="true"
				/>
			}
			pendingLabel={sharedT("deactivating")}
			cancelLabel={t("deactivateDialog.cancel")}
			onConfirm={() => onConfirm(tenant.id)}
			errorTitle={t("errors.update.title")}
			errorDescription={t("errors.update.description")}
		/>
	);
}
