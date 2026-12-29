"use client";

import { AlertCircle, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface OutcomeDialogContentProps {
	tone: "success" | "error";
	title: string;
	description: string;
	actionLabel: string;
	actionVariant?: "default" | "destructive";
	onAction: () => void;
}

export function OutcomeDialogContent({
	tone,
	title,
	description,
	actionLabel,
	actionVariant = "default",
	onAction,
}: OutcomeDialogContentProps) {
	const Icon = tone === "error" ? AlertCircle : CircleCheck;

	return (
		<>
			<DialogHeader className="items-center text-center">
				<div
					className={cn(
						"mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full",
						tone === "error" ? "bg-destructive/10" : "bg-primary/10",
					)}
				>
					<Icon
						className={cn(
							"h-6 w-6",
							tone === "error" ? "text-destructive" : "text-primary",
						)}
						aria-hidden="true"
					/>
				</div>
				<DialogTitle className="text-center">{title}</DialogTitle>
			</DialogHeader>
			<DialogDescription className="text-center leading-relaxed">
				{description}
			</DialogDescription>
			<div className="flex justify-center pt-2">
				<Button
					type="button"
					variant={actionVariant}
					onClick={onAction}
					className="w-full"
				>
					{actionLabel}
				</Button>
			</div>
		</>
	);
}

interface OutcomeDialogProps extends OutcomeDialogContentProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	className?: string;
}

export function OutcomeDialog({
	open,
	onOpenChange,
	className,
	...contentProps
}: OutcomeDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className={className}>
				<OutcomeDialogContent {...contentProps} />
			</DialogContent>
		</Dialog>
	);
}
