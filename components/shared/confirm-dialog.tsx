"use client";

import { AlertTriangle } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { DialogActions } from "@/components/shared/dialog-actions";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { useDialogSubmission } from "@/components/shared/use-dialog-submission";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	message: ReactNode;
	warning?: ReactNode;
	children?: ReactNode | ((isSubmitting: boolean) => ReactNode);
	confirmLabel: string;
	pendingLabel: string;
	cancelLabel: string;
	onConfirm: () => Promise<void>;
	confirmDisabled?: boolean;
	confirmVariant?: "default" | "destructive";
	icon?: ReactNode;
	errorTitle: string;
	errorDescription: string;
}

export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	message,
	warning,
	children,
	confirmLabel,
	pendingLabel,
	cancelLabel,
	onConfirm,
	confirmDisabled = false,
	confirmVariant = "destructive",
	icon,
	errorTitle,
	errorDescription,
}: ConfirmDialogProps) {
	const { isSubmitting, execute, handleOpenChange } = useDialogSubmission(
		open,
		onOpenChange,
	);
	const [errorOpen, setErrorOpen] = useState(false);

	useEffect(() => {
		if (!open) {
			setErrorOpen(false);
		}
	}, [open]);

	const handleConfirm = () => {
		if (confirmDisabled) return;
		void execute(onConfirm, {
			onError: () => setErrorOpen(true),
		});
	};

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent aria-busy={isSubmitting || undefined}>
					<DialogHeader>
						<DialogTitle className="flex items-center justify-center gap-2">
							{icon ?? (
								<AlertTriangle
									className="h-5 w-5 shrink-0 text-amber-600"
									aria-hidden="true"
								/>
							)}
							<span>{title}</span>
						</DialogTitle>
					</DialogHeader>

					<DialogDescription asChild>
						<div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
							<p>{message}</p>
							{warning ? <p className="text-amber-700">{warning}</p> : null}
						</div>
					</DialogDescription>

					{typeof children === "function" ? children(isSubmitting) : children}

					<DialogActions
						primaryLabel={confirmLabel}
						pendingLabel={pendingLabel}
						cancelLabel={cancelLabel}
						isSubmitting={isSubmitting}
						primaryDisabled={confirmDisabled}
						primaryVariant={confirmVariant}
						primaryType="button"
						onPrimaryClick={handleConfirm}
						onCancel={() => handleOpenChange(false)}
					/>
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorOpen}
				onOpenChange={setErrorOpen}
				title={errorTitle}
				description={errorDescription}
			/>
		</>
	);
}
