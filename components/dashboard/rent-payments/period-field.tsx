"use client";

import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatMonthYear } from "@/lib/utils";
import { MonthPicker } from "./month-picker";

interface PeriodFieldProps {
	period: string;
	disabled?: boolean;
	disabledMonths: string[];
	isInvalid: boolean;
	isFixed: boolean;
	onChange: (period: string) => void;
}

export function PeriodField({
	period,
	disabled = false,
	disabledMonths,
	isInvalid,
	isFixed,
	onChange,
}: PeriodFieldProps) {
	const t = useTranslations("app.rentPayments");

	if (!isFixed) {
		return (
			<div className="space-y-2">
				<label htmlFor="period" className="text-sm font-medium">
					{t("form.period")}
				</label>
				<MonthPicker
					id="period"
					value={period}
					onChange={onChange}
					disabled={disabled}
					disabledMonths={disabledMonths}
					helperText={
						isInvalid && !disabled ? t("form.errors.monthOccupied") : undefined
					}
					className="mt-2"
				/>
			</div>
		);
	}

	// A period change would create a new record, which the free-plan lock blocks.
	return (
		<div className="space-y-2">
			<p className="text-sm font-medium">{t("form.period")}</p>
			<div className="flex h-12 items-center justify-between rounded-xl border border-border bg-secondary/50 px-4 text-base">
				{formatMonthYear(period)}
				<Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
			</div>
			<p className="text-sm leading-relaxed text-muted-foreground">
				{t("form.periodLockedNote")}
			</p>
		</div>
	);
}
