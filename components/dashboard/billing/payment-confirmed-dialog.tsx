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
				className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto focus:outline-none gap-0 p-0 sm:max-w-[28rem]"
			>
				<div className="flex flex-col px-6 pt-9 pb-7 sm:px-8 sm:pt-10 sm:pb-8">
					<DialogHeader className="space-y-0 text-center">
						<div className="flex items-center justify-center gap-3">
							<span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
								<CircleCheck className="size-5" aria-hidden="true" />
							</span>
							<DialogTitle className="text-2xl leading-snug tracking-tight">
								{t("confirmedTitle")}
							</DialogTitle>
						</div>
						<DialogDescription className="mt-3 text-left text-[15px] leading-relaxed text-pretty">
							{paidThrough
								? t("confirmedBodyWithDate", { date: date(paidThrough) })
								: t("confirmedBody")}
						</DialogDescription>
					</DialogHeader>
					<Button
						type="button"
						size="lg"
						onClick={() => onOpenChange(false)}
						className="mt-7 w-full"
					>
						{t("close")}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
