"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { AmountInput } from "@/components/shared/amount-input";
import { Input } from "@/components/ui/input";
import { CURRENCY_CODE } from "@/lib/constants";
import { cn, formatCurrency } from "@/lib/utils";
import type { ServiceCharge } from "./types";

type ReadingField = "previousReading" | "currentReading";
export type EditableField = "flatAmount" | "usage" | ReadingField;
export type ReadingErrorKey = "readingRequired" | "readingInvalid";

interface MeterReadingInputProps {
	charge: ServiceCharge;
	field: ReadingField;
	label: string;
	ariaLabel: string;
	errorId: string;
	disabled?: boolean;
	isInvalid: boolean;
	onChange: (field: ReadingField, value: string) => void;
	onFocus: () => void;
	onBlur: () => void;
}

function MeterReadingInput({
	charge,
	field,
	label,
	ariaLabel,
	errorId,
	disabled = false,
	isInvalid,
	onChange,
	onFocus,
	onBlur,
}: MeterReadingInputProps) {
	const inputId = `charge-${field === "previousReading" ? "previous" : "current"}-${charge.serviceId}`;

	return (
		<label htmlFor={inputId} className="grid min-w-0 gap-1">
			<span className="text-[11px] font-medium text-muted-foreground">
				{label}
			</span>
			<Input
				id={inputId}
				type="text"
				inputMode="decimal"
				value={charge[field]?.toString() ?? ""}
				onChange={(event) =>
					onChange(field, event.target.value.replace(/[^0-9.]/g, ""))
				}
				disabled={disabled}
				onFocus={onFocus}
				onBlur={onBlur}
				data-tour-target={field === "currentReading" ? "" : undefined}
				className={cn(
					"h-9 w-full text-right tabular-nums",
					isInvalid && "border-destructive focus-visible:ring-destructive",
				)}
				aria-label={ariaLabel}
				aria-invalid={isInvalid}
				aria-describedby={isInvalid ? errorId : undefined}
			/>
		</label>
	);
}

interface ServiceChargeCardProps {
	charge: ServiceCharge;
	disabled?: boolean;
	readingErrorKey: ReadingErrorKey | null;
	onChange: (field: EditableField, value: string) => void;
}

export function ServiceChargeCard({
	charge,
	disabled = false,
	readingErrorKey,
	onChange,
}: ServiceChargeCardProps) {
	const t = useTranslations("app.rentPayments");

	const [focusedField, setFocusedField] = useState<ReadingField | null>(null);
	const [hasBlurred, setHasBlurred] = useState(false);

	const unit = charge.unitLabel ?? t("unit");
	const isReadingInvalid =
		readingErrorKey !== null && hasBlurred && focusedField === null;
	const readingErrorId = `reading-error-${charge.serviceId}`;

	const metaParts: string[] = [];
	if (charge.pricingType === "flat") {
		metaParts.push(t("flat"));
	} else if (charge.unitPrice != null) {
		metaParts.push(`${formatCurrency(charge.unitPrice)}/${unit}`);
	}
	if (charge.isMetered && charge.usage != null) {
		metaParts.push(`${t("usage")}: ${charge.usage} ${unit}`);
	}

	return (
		<div
			className={cn(
				"rounded-xl border border-border/60 bg-card p-3",
				isReadingInvalid && "border-destructive/60",
			)}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-sm font-medium leading-snug wrap-anywhere">
						{charge.serviceName}
					</p>
					{metaParts.length > 0 && (
						<p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
							{metaParts.join(" · ")}
						</p>
					)}
				</div>
				<p className="shrink-0 text-sm font-medium tabular-nums">
					{formatCurrency(charge.total)}
				</p>
			</div>

			<div className="mt-2.5">
				{charge.pricingType === "flat" ? (
					<label
						htmlFor={`charge-flat-${charge.serviceId}`}
						className="flex items-center justify-between gap-3"
					>
						<span className="text-[11px] font-medium text-muted-foreground">
							{t("chargeAmount")}
						</span>
						<div className="relative w-40 shrink-0">
							<AmountInput
								id={`charge-flat-${charge.serviceId}`}
								value={charge.flatAmount?.toString() ?? ""}
								onChange={(value) => onChange("flatAmount", value)}
								disabled={disabled}
								className="h-9 w-full pr-12 text-right"
								aria-label={`${charge.serviceName} flat amount`}
							/>
							<span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
								{CURRENCY_CODE}
							</span>
						</div>
					</label>
				) : charge.isMetered ? (
					<>
						<div className="grid grid-cols-2 gap-2.5">
							<MeterReadingInput
								charge={charge}
								field="previousReading"
								label={t("previousReading")}
								ariaLabel={`${charge.serviceName} previous reading`}
								errorId={readingErrorId}
								disabled={disabled}
								isInvalid={isReadingInvalid}
								onChange={onChange}
								onFocus={() => setFocusedField("previousReading")}
								onBlur={() => {
									setFocusedField(null);
									setHasBlurred(true);
								}}
							/>
							<MeterReadingInput
								charge={charge}
								field="currentReading"
								label={t("currentReading")}
								ariaLabel={`${charge.serviceName} current reading`}
								errorId={readingErrorId}
								disabled={disabled}
								isInvalid={isReadingInvalid}
								onChange={onChange}
								onFocus={() => setFocusedField("currentReading")}
								onBlur={() => {
									setFocusedField(null);
									setHasBlurred(true);
								}}
							/>
						</div>
						{readingErrorKey && isReadingInvalid && (
							<p
								id={readingErrorId}
								role="alert"
								className="mt-2 text-xs text-destructive"
							>
								{t(readingErrorKey)}
							</p>
						)}
					</>
				) : (
					<label
						htmlFor={`charge-usage-${charge.serviceId}`}
						className="flex items-center justify-between gap-3"
					>
						<span className="text-[11px] font-medium text-muted-foreground">
							{t("usage")} ({unit})
						</span>
						<AmountInput
							id={`charge-usage-${charge.serviceId}`}
							value={charge.usage?.toString() ?? ""}
							onChange={(value) => onChange("usage", value)}
							disabled={disabled}
							data-tour-target=""
							className="h-9 w-32 shrink-0 text-right tabular-nums"
							aria-label={`${charge.serviceName} usage`}
						/>
					</label>
				)}
			</div>
		</div>
	);
}
