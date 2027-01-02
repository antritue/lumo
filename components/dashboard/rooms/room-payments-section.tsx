"use client";

import { ArrowRight, Info, Lock, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { getPaymentStatusBadgeClasses } from "@/components/dashboard/rent-payments/payment-status-badge";
import { RentPaymentsList } from "@/components/dashboard/rent-payments/rent-payments-list";
import type {
	PaymentRecord,
	ServiceCharge,
} from "@/components/dashboard/rent-payments/types";
import { useTourAdvance } from "@/components/dashboard/tour/use-tour-advance";
import { useTourAnchor } from "@/components/dashboard/tour/use-tour-anchor";
import { ErrorState } from "@/components/shared/error-state";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { FREE_ROOM_LIMIT } from "@/lib/constants";

interface RoomPaymentsSectionProps {
	payments: PaymentRecord[];
	onAdd: () => void;
	onEdit: (payment: PaymentRecord) => void;
	onDelete: (payment: PaymentRecord) => void;
	onToggleStatus: (payment: PaymentRecord) => void;
	togglingPaymentId: string | null;
	isPaymentsLoading?: boolean;
	isPaymentsFetchFailed?: boolean;
	onRetryPayments?: () => void;
	serviceChargesByPeriod?: Record<string, ServiceCharge[]>;
	isChargesLoaded?: boolean;
	isPaymentLocked?: boolean;
}

export function RoomPaymentsSection({
	payments,
	onAdd,
	onEdit,
	onDelete,
	onToggleStatus,
	togglingPaymentId,
	isPaymentsLoading,
	isPaymentsFetchFailed,
	onRetryPayments,
	serviceChargesByPeriod,
	isChargesLoaded = true,
	isPaymentLocked = false,
}: RoomPaymentsSectionProps) {
	const t = useTranslations("app.rentPayments");
	const addPaymentAnchor = useTourAnchor<HTMLButtonElement>("room-add-payment");
	const advanceTour = useTourAdvance("room-add-payment");

	return (
		<div className="space-y-4">
			{!isPaymentsFetchFailed && (
				<div className="space-y-2">
					<div className="flex items-center gap-3">
						<h3 className="text-sm font-medium text-foreground">
							{t("listTitle")}
						</h3>
						<Popover>
							<PopoverTrigger asChild>
								<button
									type="button"
									className="flex items-center justify-center h-4 w-4 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
									aria-label={t("statusToggleInfoLabel")}
								>
									<Info className="h-3.5 w-3.5" />
								</button>
							</PopoverTrigger>
							<PopoverContent
								side="top"
								align="start"
								className="max-w-64 text-xs leading-relaxed space-y-2"
							>
								<p>
									{t.rich("statusToggleTooltip", {
										pending: (chunks) => (
											<span
												className={getPaymentStatusBadgeClasses("pending", {
													interactive: false,
												})}
											>
												{chunks}
											</span>
										),
										paid: (chunks) => (
											<span
												className={getPaymentStatusBadgeClasses("paid", {
													interactive: false,
												})}
											>
												{chunks}
											</span>
										),
									})}
								</p>
							</PopoverContent>
						</Popover>
						<div className="flex-1" />
						{isPaymentLocked ? (
							<span
								className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-muted-foreground"
								aria-hidden="true"
							>
								<Lock className="h-4 w-4" />
							</span>
						) : (
							<button
								{...addPaymentAnchor.props(
									"flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer",
								)}
								type="button"
								onClick={() => {
									advanceTour();
									onAdd();
								}}
								disabled={isPaymentsLoading}
								aria-label={t("addButton")}
							>
								<Plus className="h-4 w-4" />
							</button>
						)}
					</div>
					{isPaymentLocked && (
						<div className="rounded-xl border border-border bg-secondary px-4 py-3.5">
							<div className="flex items-center gap-2">
								<Lock
									className="h-4 w-4 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
								<p className="text-sm font-medium text-foreground">
									{t("lockedTitle")}
								</p>
							</div>
							<p className="mt-1.5 text-sm text-pretty leading-relaxed text-muted-foreground">
								{t("lockedDescription", { limit: FREE_ROOM_LIMIT })}
							</p>
							<button
								type="button"
								onClick={onAdd}
								className="mt-2 -mb-1 inline-flex items-center gap-1 rounded-sm py-1 text-sm font-medium text-primary hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
							>
								{t("lockedUpgrade")}
								<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
							</button>
						</div>
					)}
				</div>
			)}

			{isPaymentsFetchFailed ? (
				<ErrorState onRetry={onRetryPayments} />
			) : isPaymentsLoading || !isChargesLoaded ? (
				<div className="space-y-2">
					{["rp-sk-0", "rp-sk-1"].map((key) => (
						<div
							key={key}
							className="flex items-center gap-3 px-3.5 py-3 rounded-xl"
						>
							<Skeleton className="h-8 w-8 rounded-lg" />
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-5 w-16 rounded-full" />
							<div className="flex-1" />
							<Skeleton className="h-4 w-20" />
							<Skeleton className="h-7 w-7 rounded-md" />
						</div>
					))}
				</div>
			) : (
				<RentPaymentsList
					payments={payments}
					onEdit={onEdit}
					onDelete={onDelete}
					onToggleStatus={onToggleStatus}
					togglingPaymentId={togglingPaymentId}
					serviceChargesByPeriod={serviceChargesByPeriod}
				/>
			)}
		</div>
	);
}
