"use client";

import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn, formatPeriod } from "@/lib/utils";

interface MonthPickerProps {
	id?: string;
	value?: string; // YYYY-MM
	onChange: (value: string) => void;
	className?: string;
	disabled?: boolean;
	disabledMonths?: string[];
	helperText?: string;
}

export function MonthPicker({
	id,
	value,
	onChange,
	className,
	disabled = false,
	disabledMonths = [],
	helperText,
}: MonthPickerProps) {
	const t = useTranslations("app.rentPayments.form");
	const locale = useLocale();
	const [isOpen, setIsOpen] = useState(false);

	// Parse current value or use current date (work with YYYY-MM strings to avoid timezone issues)
	const today = new Date();
	const currentYearMonth = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, "0")}`;
	const initialYear = value
		? parseInt(value.split("-")[0], 10)
		: today.getFullYear();
	const [viewYear, setViewYear] = useState(initialYear);

	// Generate month names for the current locale
	const monthNames = useMemo(() => {
		const formatter = new Intl.DateTimeFormat(locale, { month: "short" });
		return Array.from({ length: 12 }, (_, i) =>
			formatter.format(new Date(2024, i, 1)),
		);
	}, [locale]);

	const handleMonthSelect = (monthIndex: number) => {
		const formattedMonth = (monthIndex + 1).toString().padStart(2, "0");
		onChange(`${viewYear}-${formattedMonth}`);
		setIsOpen(false);
	};

	const setThisMonth = () => {
		const currentYear = today.getFullYear();
		const currentMonth = (today.getMonth() + 1).toString().padStart(2, "0");
		setViewYear(currentYear);
		onChange(`${currentYear}-${currentMonth}`);
		setIsOpen(false);
	};

	const clearSelection = () => {
		onChange("");
		setIsOpen(false);
	};

	const displayValue = value ? formatPeriod(value) : "";
	const popoverOpen = isOpen && !disabled;

	return (
		<div className="space-y-1.5">
			<Popover
				open={popoverOpen}
				onOpenChange={(nextOpen) => {
					if (!disabled) setIsOpen(nextOpen);
				}}
			>
				<PopoverTrigger asChild>
					<Button
						id={id}
						variant="outline"
						role="combobox"
						aria-expanded={popoverOpen}
						disabled={disabled}
						className={cn(
							"w-full justify-between h-12 px-4 rounded-xl font-normal text-base border-border bg-background hover:bg-background/80 active:scale-98 transition-all",
							!value && "text-muted-foreground",
							className,
						)}
					>
						<span className="truncate">{displayValue || t("selectMonth")}</span>
						<CalendarIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
					</Button>
				</PopoverTrigger>
				<PopoverContent
					className="p-5 w-80 shadow-soft-lg border-border"
					align="start"
				>
					<div className="flex flex-col space-y-5">
						<div className="flex items-center justify-between px-1">
							<Button
								variant="ghost"
								size="icon"
								className="h-9 w-9 rounded-full hover:bg-secondary transition-colors"
								onClick={() => setViewYear(viewYear - 1)}
							>
								<ChevronLeft className="h-5 w-5" />
							</Button>
							<span className="text-lg font-semibold tracking-tight">
								{viewYear}
							</span>
							<Button
								variant="ghost"
								size="icon"
								className="h-9 w-9 rounded-full hover:bg-secondary transition-colors"
								onClick={() => setViewYear(viewYear + 1)}
							>
								<ChevronRight className="h-5 w-5" />
							</Button>
						</div>
						<div className="grid grid-cols-3 gap-2">
							{monthNames.map((month, index) => {
								const monthValue = `${viewYear}-${(index + 1).toString().padStart(2, "0")}`;
								const isSelected = value === monthValue;
								const isCurrent = currentYearMonth === monthValue;
								const isDisabled = disabledMonths.includes(monthValue);

								return (
									<Button
										key={month}
										variant={isSelected ? "default" : "ghost"}
										disabled={isDisabled}
										className={cn(
											"h-12 rounded-xl text-sm font-medium transition-all duration-200",
											isSelected &&
												"shadow-soft bg-primary hover:bg-primary/90",
											isCurrent &&
												!isSelected &&
												"bg-secondary text-primary font-bold",
											!isSelected && !isCurrent && "hover:bg-secondary",
											isDisabled && "opacity-50 cursor-not-allowed",
										)}
										onClick={() => handleMonthSelect(index)}
									>
										{month}
									</Button>
								);
							})}
						</div>
						<div className="flex items-center justify-between border-t border-border/50 pt-4 px-1">
							<Button
								variant="ghost"
								size="sm"
								className="text-muted-foreground hover:text-foreground h-10 px-4 rounded-xl transition-colors hover:bg-secondary"
								onClick={clearSelection}
							>
								{t("clear")}
							</Button>
							<Button
								variant="ghost"
								size="sm"
								className="text-primary hover:text-primary/80 h-10 px-4 rounded-xl font-bold transition-colors hover:bg-secondary"
								onClick={setThisMonth}
							>
								{t("thisMonth")}
							</Button>
						</div>
					</div>
				</PopoverContent>
			</Popover>
			{helperText && (
				<p className="text-sm font-medium text-destructive px-1 animate-in fade-in slide-in-from-top-1 duration-200">
					{helperText}
				</p>
			)}
		</div>
	);
}
