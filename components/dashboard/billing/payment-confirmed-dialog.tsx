"use client";

import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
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
	const dialogRef = useRef<HTMLDivElement>(null);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				ref={dialogRef}
				tabIndex={-1}
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					dialogRef.current?.focus();
				}}
				className="max-h-[calc(100dvh-2rem)] overflow-y-auto focus:outline-none"
			>
				<DialogHeader>
					<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
						<CircleCheck className="h-6 w-6 text-primary" aria-hidden="true" />
					</div>
					<DialogTitle className="text-center">
						{t("confirmedTitle")}
					</DialogTitle>
					<DialogDescription className="sr-only">
						{t("confirmedTitle")}
					</DialogDescription>
				</DialogHeader>
				<p className="text-center text-sm text-muted-foreground leading-relaxed">
					{paidThrough
						? t("confirmedBodyWithDate", { date: date(paidThrough) })
						: t("confirmedBody")}
				</p>
				<div className="flex justify-center pt-2">
					<Button
						type="button"
						onClick={() => onOpenChange(false)}
						className="w-full"
					>
						{t("close")}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
