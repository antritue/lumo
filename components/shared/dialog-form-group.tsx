"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DialogFormGroupProps {
	legendId?: string;
	label: ReactNode;
	children: ReactNode;
	className?: string;
	contentClassName?: string;
	role?: "group" | "radiogroup";
}

export function DialogFormGroup({
	legendId,
	label,
	children,
	className,
	contentClassName,
	role,
}: DialogFormGroupProps) {
	return (
		<fieldset className={cn("space-y-2", className)}>
			<legend id={legendId} className="text-sm font-medium">
				{label}
			</legend>
			<div
				className={contentClassName}
				{...(role ? { role, "aria-labelledby": legendId } : {})}
			>
				{children}
			</div>
		</fieldset>
	);
}
