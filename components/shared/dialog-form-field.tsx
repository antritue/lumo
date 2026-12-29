"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DialogFormFieldProps {
	id: string;
	label: ReactNode;
	optionalLabel?: string;
	error?: string;
	errorId?: string;
	children: ReactNode;
	className?: string;
}

export function DialogFormField({
	id,
	label,
	optionalLabel,
	error,
	errorId,
	children,
	className,
}: DialogFormFieldProps) {
	return (
		<div className={cn("space-y-2", className)}>
			<label htmlFor={id} className="text-sm font-medium">
				{label}
				{optionalLabel ? (
					<span className="ml-1 font-normal text-muted-foreground">
						({optionalLabel})
					</span>
				) : null}
			</label>
			<div className="mt-2 space-y-2">{children}</div>
			{error ? (
				<p id={errorId ?? `${id}-error`} className="text-xs text-destructive">
					{error}
				</p>
			) : null}
		</div>
	);
}
