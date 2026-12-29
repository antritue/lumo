"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DialogActionsProps {
	primaryLabel: string;
	pendingLabel: string;
	cancelLabel: string;
	isSubmitting: boolean;
	primaryDisabled?: boolean;
	primaryVariant?: "default" | "destructive";
	primaryType?: "submit" | "button";
	onPrimaryClick?: () => void;
	onCancel: () => void;
}

export function DialogActions({
	primaryLabel,
	pendingLabel,
	cancelLabel,
	isSubmitting,
	primaryDisabled = false,
	primaryVariant = "default",
	primaryType = "submit",
	onPrimaryClick,
	onCancel,
}: DialogActionsProps) {
	return (
		<div className="flex gap-3">
			<Button
				type={primaryType}
				variant={primaryVariant}
				size="lg"
				className="flex-1"
				disabled={primaryDisabled || isSubmitting}
				aria-busy={isSubmitting || undefined}
				onClick={primaryType === "button" ? onPrimaryClick : undefined}
			>
				{isSubmitting && (
					<Loader2 className="size-4 animate-spin" aria-hidden="true" />
				)}
				{isSubmitting ? pendingLabel : primaryLabel}
			</Button>
			<Button
				type="button"
				variant="outline"
				size="lg"
				className="flex-1"
				disabled={isSubmitting}
				onClick={onCancel}
			>
				{cancelLabel}
			</Button>
		</div>
	);
}
