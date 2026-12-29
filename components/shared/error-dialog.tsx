"use client";

import { useTranslations } from "next-intl";
import { OutcomeDialog } from "./outcome-dialog";

interface ErrorDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title?: string;
	description?: string;
}

export function ErrorDialog({
	open,
	onOpenChange,
	title,
	description,
}: ErrorDialogProps) {
	const t = useTranslations("app.shared.dialog");

	return (
		<OutcomeDialog
			open={open}
			onOpenChange={onOpenChange}
			tone="error"
			title={title ?? t("errorTitle")}
			description={description ?? t("errorDescription")}
			actionLabel={t("close")}
			actionVariant="destructive"
			onAction={() => onOpenChange(false)}
		/>
	);
}
