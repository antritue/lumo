"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { PlanSelector } from "./plan-selector";
import { TransferPanel } from "./transfer-panel";
import { usePrepaidCheckout } from "./use-prepaid-checkout";

interface PrepaidBillingDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function PrepaidBillingDialog({
	open,
	onOpenChange,
}: PrepaidBillingDialogProps) {
	const checkoutT = useTranslations("prepaidBilling.checkout");
	const {
		phase,
		errorType,
		confirmation,
		choosePlan,
		cancelOrder,
		dismissError,
	} = usePrepaidCheckout(open);
	const dialogRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (open && confirmation) {
			onOpenChange(false);
		}
	}, [open, confirmation, onOpenChange]);

	const handleCancelOrder = async () => {
		if (await cancelOrder()) {
			onOpenChange(false);
		}
	};

	const errorKey = errorType ?? "start";
	const order = "order" in phase ? phase.order : null;
	const cancelling = phase.type === "cancelling";
	const cancelDisabled = phase.type === "updating" || cancelling;

	return (
		<>
			<Dialog open={open && !confirmation} onOpenChange={onOpenChange}>
				<DialogContent
					ref={dialogRef}
					tabIndex={-1}
					onOpenAutoFocus={(event) => {
						event.preventDefault();
						dialogRef.current?.focus();
					}}
					className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto focus:outline-none gap-5 p-5 sm:max-w-[44rem] sm:p-6"
				>
					<DialogHeader className="pr-8">
						<DialogTitle>{checkoutT("transferTitle")}</DialogTitle>
						<DialogDescription className="text-balance">
							{checkoutT("transferIntro")}
						</DialogDescription>
					</DialogHeader>

					<PlanSelector phase={phase} onChoose={choosePlan} />

					<TransferPanel phase={phase} />

					{order && (
						<DialogFooter className="sm:flex-row sm:items-center sm:justify-end">
							<Button
								type="button"
								variant="outline"
								disabled={cancelDisabled}
								onClick={handleCancelOrder}
								className="w-full sm:w-auto"
							>
								{cancelling && (
									<Loader2 className="size-4 animate-spin" aria-hidden="true" />
								)}
								{checkoutT("cancelOrder")}
							</Button>
						</DialogFooter>
					)}
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorType !== null}
				onOpenChange={(nextOpen) => {
					if (!nextOpen) {
						dismissError();
					}
				}}
				title={checkoutT(`errors.${errorKey}.title`)}
				description={checkoutT(`errors.${errorKey}.description`)}
			/>
		</>
	);
}
