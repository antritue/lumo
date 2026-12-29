"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DialogFormField } from "@/components/shared/dialog-form-field";
import { Input } from "@/components/ui/input";

const DELETE_CONFIRMATION = "DELETE";

interface DeleteAccountDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => Promise<void>;
}

export function DeleteAccountDialog({
	open,
	onOpenChange,
	onConfirm,
}: DeleteAccountDialogProps) {
	const t = useTranslations("app.settings");
	const sharedT = useTranslations("app.shared.dialog");
	const [confirmText, setConfirmText] = useState("");

	useEffect(() => {
		if (!open) {
			setConfirmText("");
		}
	}, [open]);

	const canConfirm = confirmText.trim().toUpperCase() === DELETE_CONFIRMATION;

	return (
		<ConfirmDialog
			open={open}
			onOpenChange={onOpenChange}
			title={t("deleteAccountTitle")}
			message={t("deleteAccountMessage")}
			confirmLabel={t("deleteAccountConfirm")}
			pendingLabel={sharedT("deleting")}
			cancelLabel={t("cancel")}
			onConfirm={onConfirm}
			confirmDisabled={!canConfirm}
			errorTitle={t("errors.delete.title")}
			errorDescription={t("errors.delete.description")}
		>
			{(isSubmitting) => (
				<DialogFormField
					id="delete-confirm"
					label={t("deleteAccountConfirmFieldLabel")}
				>
					<Input
						id="delete-confirm"
						value={confirmText}
						onChange={(e) => setConfirmText(e.target.value)}
						placeholder={DELETE_CONFIRMATION}
						autoComplete="off"
						disabled={isSubmitting}
						aria-describedby="delete-confirm-hint"
						data-testid="delete-confirm-input"
					/>
					<p id="delete-confirm-hint" className="text-xs text-muted-foreground">
						{t("deleteAccountConfirmLabel")}
					</p>
				</DialogFormField>
			)}
		</ConfirmDialog>
	);
}
