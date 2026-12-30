"use client";

import {
	ChevronDown,
	ChevronRight,
	Info,
	MoreHorizontal,
	Pencil,
	Receipt,
	Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { formatCurrency, formatMonthYear } from "@/lib/utils";
import { PaymentStatusBadge } from "./payment-status-badge";
import type { PaymentRecord, ServiceCharge } from "./types";

interface RentPaymentsListProps {
	payments: PaymentRecord[];
	onEdit?: (payment: PaymentRecord) => void;
	onDelete?: (payment: PaymentRecord) => void;
	onToggleStatus: (payment: PaymentRecord) => void;
	togglingPaymentId: string | null;
	serviceChargesByPeriod?: Record<string, ServiceCharge[]>;
}

export function RentPaymentsList({
	payments,
	onEdit,
	onDelete,
	onToggleStatus,
	togglingPaymentId,
	serviceChargesByPeriod = {},
}: RentPaymentsListProps) {
	const t = useTranslations("app.rentPayments");
	const [expandedId, setExpandedId] = useState<string | null>(null);

	if (payments.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center text-center py-8">
				<div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary mb-4">
					<Receipt className="h-6 w-6 text-muted-foreground" />
				</div>
				<p className="text-base font-medium text-foreground mb-1">
					{t("emptyMessage")}
				</p>
				<p className="text-sm text-muted-foreground max-w-sm">
					{t("emptySubtitle")}
				</p>
			</div>
		);
	}

	const calculateServiceTotal = (charges: ServiceCharge[]): number => {
		return charges.reduce((sum, c) => sum + c.total, 0);
	};

	const toggleExpand = (id: string) => {
		setExpandedId((prev) => (prev === id ? null : id));
	};

	return (
		<div className="space-y-2">
			{payments.map((payment) => {
				const isExpanded = expandedId === payment.id;
				const charges = serviceChargesByPeriod[payment.period];
				const isExpandable = !!charges && charges.length > 0;
				const serviceTotal = charges ? calculateServiceTotal(charges) : 0;

				return (
					<div key={payment.id}>
						<div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-3 rounded-xl border border-border w-full sm:gap-y-1.5">
							{isExpandable ? (
								<button
									type="button"
									onClick={() => toggleExpand(payment.id)}
									aria-expanded={isExpanded}
									className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer bg-transparent border-0 p-0 rounded-md hover:bg-muted/50 transition-colors sm:flex-none"
								>
									<span className="flex items-center justify-center rounded-lg bg-secondary p-2 shrink-0">
										{isExpanded ? (
											<ChevronDown className="h-4 w-4 text-muted-foreground" />
										) : (
											<ChevronRight className="h-4 w-4 text-muted-foreground" />
										)}
									</span>
									<p className="truncate text-sm font-medium text-foreground">
										{formatMonthYear(payment.period)}
									</p>
								</button>
							) : (
								<div className="flex flex-1 items-center gap-3 min-w-0 sm:flex-none">
									<span className="flex items-center justify-center rounded-lg bg-secondary p-2 shrink-0">
										<Receipt className="h-4 w-4 text-muted-foreground" />
									</span>
									<p className="truncate text-sm font-medium text-foreground">
										{formatMonthYear(payment.period)}
									</p>
								</div>
							)}
							<PaymentStatusBadge
								status={payment.status}
								onClick={() => onToggleStatus(payment)}
								isLoading={togglingPaymentId === payment.id}
							/>
							<div className="hidden flex-1 sm:block" />
							<div className="order-last basis-full pl-11 flex flex-wrap items-baseline text-left shrink-0 sm:order-none sm:basis-auto sm:pl-0 sm:block sm:text-right">
								<p className="text-base font-semibold text-foreground tabular-nums sm:text-sm sm:normal-nums">
									{formatCurrency(payment.rentAmount + serviceTotal)}
								</p>
								{serviceTotal > 0 && (
									<div className="ml-1.5 flex items-baseline gap-1.5 sm:ml-0 sm:justify-end">
										<span
											aria-hidden="true"
											className="text-xs text-muted-foreground sm:hidden"
										>
											·
										</span>
										<p className="text-xs text-muted-foreground">
											{t("includesServices")}
										</p>
									</div>
								)}
							</div>
							{(onEdit || onDelete) && (
								<Popover>
									<PopoverTrigger asChild>
										<button
											type="button"
											onClick={(e) => e.stopPropagation()}
											className="flex items-center justify-center h-7 w-7 rounded-md hover:bg-muted transition-colors cursor-pointer shrink-0"
										>
											<MoreHorizontal className="h-4 w-4" />
										</button>
									</PopoverTrigger>
									<PopoverContent align="end" className="w-36 p-1.5">
										<div className="flex flex-col gap-0.5">
											{onEdit && (
												<button
													type="button"
													onClick={() => onEdit(payment)}
													className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg hover:bg-muted transition-colors cursor-pointer text-left"
												>
													<Pencil className="h-3.5 w-3.5" />
													{t("edit")}
												</button>
											)}
											{onDelete && (
												<button
													type="button"
													onClick={() => onDelete(payment)}
													className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-lg hover:bg-muted hover:text-destructive transition-colors cursor-pointer text-left"
												>
													<Trash2 className="h-3.5 w-3.5" />
													{t("delete")}
												</button>
											)}
										</div>
									</PopoverContent>
								</Popover>
							)}
						</div>

						{isExpanded && charges && charges.length > 0 && (
							<div className="mx-3.5 px-3 py-3 rounded-b-xl border border-t-0 border-border bg-muted/30">
								<div className="space-y-2">
									<div className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">{t("rent")}</span>
										<span className="font-medium">
											{formatCurrency(payment.rentAmount)}
										</span>
									</div>
									{charges.map((charge) => (
										<div
											key={charge.serviceId}
											className="flex items-center justify-between text-sm"
										>
											<span className="text-muted-foreground">
												{charge.serviceName}
												{charge.pricingType === "variable" &&
													charge.isMetered &&
													charge.previousReading != null &&
													charge.currentReading != null && (
														<span className="text-xs text-muted-foreground ml-1">
															({charge.previousReading} →{" "}
															{charge.currentReading} = {charge.usage}{" "}
															{charge.unitLabel ?? ""} ×{" "}
															{formatCurrency(charge.unitPrice ?? 0)})
														</span>
													)}
												{charge.pricingType === "variable" &&
													!charge.isMetered &&
													charge.usage != null && (
														<span className="text-xs text-muted-foreground ml-1">
															({charge.usage} {charge.unitLabel ?? ""} ×{" "}
															{formatCurrency(charge.unitPrice ?? 0)})
														</span>
													)}
											</span>
											<span className="font-medium">
												{formatCurrency(charge.total)}
											</span>
										</div>
									))}
									{payment.payerName && (
										<div className="flex items-center justify-between border-t border-border pt-2 text-sm">
											<span className="flex items-center gap-1.5 text-muted-foreground">
												{t("paidBy")}
												<Popover>
													<PopoverTrigger asChild>
														<button
															type="button"
															className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
															aria-label={t("payerSnapshotInfoLabel")}
														>
															<Info className="h-3.5 w-3.5" />
														</button>
													</PopoverTrigger>
													<PopoverContent
														side="top"
														align="start"
														className="max-w-64 text-xs leading-relaxed"
													>
														<p>{t("payerSnapshotTooltip")}</p>
													</PopoverContent>
												</Popover>
											</span>
											<span className="font-medium">{payment.payerName}</span>
										</div>
									)}
								</div>
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
}
