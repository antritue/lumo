"use client";

import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { PaymentRecord } from "./types";

interface DeleteRentPaymentDialogProps {
	payment: PaymentRecord;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: (id: string) => Promise<void>;
}

export function DeleteRentPaymentDialog({
	payment,
	open,
	onOpenChange,
	onConfirm,
}: DeleteRentPaymentDialogProps) {
	const t = useTranslations("app.rentPayments");
	const sharedT = useTranslations("app.shared.dialog");

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deleteTitle")}
			message={t("deleteDescription")}
			confirmLabel={t("deleteConfirm")}
			pendingLabel={sharedT("deleting")}
			cancelLabel={t("form.cancel")}
			onConfirm={() => onConfirm(payment.id)}
			errorTitle={t("errors.delete.title")}
			errorDescription={t("errors.delete.description")}
		/>
	);
}
