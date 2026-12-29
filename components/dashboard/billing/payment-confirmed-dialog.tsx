"use client";

import { useTranslations } from "next-intl";
import { OutcomeDialog } from "@/components/shared/outcome-dialog";
import { usePrepaidFormat } from "./prepaid-format";

interface PaymentConfirmedDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	paidThrough: string | null;
}

export function PaymentConfirmedDialog({
	open,
	onOpenChange,
	paidThrough,
}: PaymentConfirmedDialogProps) {
	const t = useTranslations("prepaidBilling.checkout");
	const { date } = usePrepaidFormat();

	return (
		<OutcomeDialog
			open={open}
			onOpenChange={onOpenChange}
			className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
			tone="success"
			title={t("confirmedTitle")}
			description={
				paidThrough
					? t("confirmedBodyWithDate", { date: date(paidThrough) })
					: t("confirmedBody")
			}
			actionLabel={t("close")}
			onAction={() => onOpenChange(false)}
		/>
	);
}
