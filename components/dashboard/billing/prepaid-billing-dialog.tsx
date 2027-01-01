"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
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
				<DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto gap-5 p-5 sm:max-w-176 sm:p-6">
					<DialogHeader className="pr-8">
						<DialogTitle>{checkoutT("transferTitle")}</DialogTitle>
						<DialogDescription className="flex items-center justify-center gap-2 text-sm font-medium text-foreground">
							<span
								aria-hidden="true"
								className="relative flex size-2 shrink-0"
							>
								<span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
								<span className="relative inline-flex size-2 rounded-full bg-primary" />
							</span>
							<span className="text-balance">{checkoutT("transferIntro")}</span>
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
