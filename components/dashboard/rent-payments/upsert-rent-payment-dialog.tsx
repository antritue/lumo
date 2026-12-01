"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
	type SubmitEvent,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { AmountInput } from "@/components/shared/amount-input";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { CURRENCY_CODE } from "@/lib/constants";
import { cn, formatCurrency } from "@/lib/utils";
import { MonthPicker } from "./month-picker";
import {
	type EditableField,
	type ReadingErrorKey,
	ServiceChargeCard,
} from "./service-charge-card";
import {
	calculateChargeValues,
	hasLowerCurrentReading,
	hasMissingMeterReading,
	isMeteredVariableCharge,
} from "./service-charges";
import type { PaymentRecord, PaymentStatus, ServiceCharge } from "./types";

interface UpsertRentPaymentDialogProps {
	mode: "add" | "edit";
	payment?: PaymentRecord;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (
		id: string | null,
		period: string,
		rentAmount: number,
		status: PaymentStatus,
	) => Promise<string>;
	defaultAmount?: number | null;
	existingPayments?: PaymentRecord[];
	initialServiceCharges: ServiceCharge[];
	onSaveServiceCharges?: (
		period: string,
		charges: ServiceCharge[],
		paymentId: string,
	) => Promise<void>;
	serviceChargesByPeriod?: Record<string, ServiceCharge[]>;
}

interface ReadingAutoFillState {
	period: string;
	reading: number;
}

type AutoFilledReadings = Map<string, ReadingAutoFillState>;

function getReadingError(charge: ServiceCharge): ReadingErrorKey | null {
	if (hasMissingMeterReading(charge)) return "readingRequired";
	if (hasLowerCurrentReading(charge)) return "readingInvalid";
	return null;
}

function isChargeFilled(charge: ServiceCharge): boolean {
	if (charge.pricingType === "flat") {
		return charge.flatAmount != null && !Number.isNaN(charge.flatAmount);
	}
	if (charge.isMetered) {
		return getReadingError(charge) === null;
	}
	return charge.usage != null && !Number.isNaN(charge.usage);
}

function findPreviousReading(
	serviceId: string,
	period: string,
	chargesByPeriod: Record<string, ServiceCharge[]>,
): number | null {
	const priorPeriods = Object.keys(chargesByPeriod)
		.filter((earlierPeriod) => earlierPeriod < period)
		.sort((a, b) => b.localeCompare(a));

	for (const priorPeriod of priorPeriods) {
		const charge = chargesByPeriod[priorPeriod]?.find(
			(candidate) => candidate.serviceId === serviceId,
		);
		if (charge?.currentReading != null) return charge.currentReading;
	}

	return null;
}

type ReadingUpdate =
	| { action: "keep" }
	| { action: "clear" }
	| { action: "set"; reading: number };

function resolveReadingUpdate(
	charge: ServiceCharge,
	period: string,
	previousReading: number | null,
	autoFilled: ReadingAutoFillState | undefined,
): ReadingUpdate {
	const currentReading = charge.previousReading;
	const wasAutoFilled =
		autoFilled != null && currentReading === autoFilled.reading;

	if (previousReading == null) {
		if (currentReading == null || !wasAutoFilled) return { action: "keep" };
		return { action: "clear" };
	}

	if (currentReading == null) {
		return { action: "set", reading: previousReading };
	}

	if (wasAutoFilled && autoFilled?.period !== period) {
		return { action: "set", reading: previousReading };
	}

	return { action: "keep" };
}

function applyAutoFilledReadings(
	charges: ServiceCharge[],
	period: string,
	chargesByPeriod: Record<string, ServiceCharge[]>,
	autoFilledReadings: AutoFilledReadings,
): { charges: ServiceCharge[]; changed: boolean } {
	let changed = false;

	const nextCharges = charges.map((charge) => {
		if (!isMeteredVariableCharge(charge)) return charge;

		const autoFilled = autoFilledReadings.get(charge.serviceId);
		const previousReading = findPreviousReading(
			charge.serviceId,
			period,
			chargesByPeriod,
		);
		const update = resolveReadingUpdate(
			charge,
			period,
			previousReading,
			autoFilled,
		);

		if (update.action === "keep") return charge;

		const targetReading = update.action === "clear" ? null : update.reading;
		if (targetReading === charge.previousReading) return charge;

		if (targetReading == null) {
			autoFilledReadings.delete(charge.serviceId);
		} else {
			autoFilledReadings.set(charge.serviceId, {
				period,
				reading: targetReading,
			});
		}

		changed = true;
		const updatedCharge = { ...charge, previousReading: targetReading };
		return { ...updatedCharge, ...calculateChargeValues(updatedCharge) };
	});

	return { charges: changed ? nextCharges : charges, changed };
}

function calculateServiceChargesTotal(charges: ServiceCharge[]): number {
	return charges.reduce((sum, charge) => sum + charge.total, 0);
}

const EMPTY_CHARGES_BY_PERIOD: Record<string, ServiceCharge[]> = {};

export function UpsertRentPaymentDialog({
	mode,
	payment,
	open,
	onOpenChange,
	onSave,
	defaultAmount,
	existingPayments = [],
	initialServiceCharges,
	onSaveServiceCharges,
	serviceChargesByPeriod = EMPTY_CHARGES_BY_PERIOD,
}: UpsertRentPaymentDialogProps) {
	const t = useTranslations("app.rentPayments");

	const currentMonth = new Date().toISOString().slice(0, 7);

	const [period, setPeriod] = useState(
		mode === "edit" && payment ? payment.period : currentMonth,
	);
	const [rentAmount, setRentAmount] = useState(
		mode === "edit" && payment
			? payment.rentAmount.toString()
			: defaultAmount
				? defaultAmount.toString()
				: "",
	);
	const [status, setStatus] = useState<PaymentStatus>(
		mode === "edit" && payment ? payment.status : "pending",
	);
	const [serviceCharges, setServiceCharges] = useState<ServiceCharge[]>([]);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errorOpen, setErrorOpen] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const autoFilledReadingsRef = useRef<AutoFilledReadings>(new Map());
	const serviceChargesRef = useRef(serviceCharges);

	const otherPayments =
		mode === "add"
			? existingPayments
			: existingPayments.filter((candidate) => candidate.id !== payment?.id);

	const takenMonths = otherPayments.map((candidate) => candidate.period);

	const isPeriodInvalid = period ? takenMonths.includes(period) : false;

	useLayoutEffect(() => {
		serviceChargesRef.current = serviceCharges;
	}, [serviceCharges]);

	// Reset form when dialog opens
	// biome-ignore lint/correctness/useExhaustiveDependencies: prior data is only used to seed readings; depending on it would reset in-progress edits whenever prior charges refresh.
	useEffect(() => {
		const nextPeriod =
			mode === "edit" && payment ? payment.period : currentMonth;

		if (open) {
			autoFilledReadingsRef.current.clear();
			setIsSubmitting(false);
			setErrorOpen(false);
			setErrorMessage("");
		}

		if (mode === "edit" && payment) {
			setPeriod(nextPeriod);
			setRentAmount(payment.rentAmount.toString());
			setStatus(payment.status);
		} else {
			setPeriod(nextPeriod);
			setRentAmount(defaultAmount ? defaultAmount.toString() : "");
			setStatus("pending");
		}

		const { charges } = applyAutoFilledReadings(
			initialServiceCharges,
			nextPeriod,
			serviceChargesByPeriod,
			autoFilledReadingsRef.current,
		);
		serviceChargesRef.current = charges;
		setServiceCharges(charges);
	}, [mode, payment, defaultAmount, currentMonth, open, initialServiceCharges]);

	// Recompute auto-filled readings when the selected period or prior data changes.
	useEffect(() => {
		const { charges, changed } = applyAutoFilledReadings(
			serviceChargesRef.current,
			period,
			serviceChargesByPeriod,
			autoFilledReadingsRef.current,
		);
		if (changed) setServiceCharges(charges);
	}, [period, serviceChargesByPeriod]);

	const serviceChargesTotal = useMemo(
		() => calculateServiceChargesTotal(serviceCharges),
		[serviceCharges],
	);

	const filledChargesCount = useMemo(
		() => serviceCharges.filter(isChargeFilled).length,
		[serviceCharges],
	);

	const areAllChargesFilled =
		serviceCharges.length > 0 && filledChargesCount === serviceCharges.length;

	const hasInvalidReadings = serviceCharges.some(
		(charge) => getReadingError(charge) !== null,
	);

	const parsedRentAmount = Number.parseFloat(rentAmount);
	const totalAmount = Number.isNaN(parsedRentAmount)
		? serviceChargesTotal
		: parsedRentAmount + serviceChargesTotal;
	const isRentAmountInvalid =
		!Number.isFinite(parsedRentAmount) || parsedRentAmount <= 0;
	const canSave =
		Boolean(period) &&
		!isPeriodInvalid &&
		!hasInvalidReadings &&
		!isRentAmountInvalid;

	const handleChargeChange = (
		index: number,
		field: EditableField,
		value: string,
	) => {
		if (field === "previousReading") {
			const charge = serviceCharges[index];
			if (charge) autoFilledReadingsRef.current.delete(charge.serviceId);
		}

		const parsed = value === "" ? null : Number.parseFloat(value);
		const nextValue =
			parsed !== null && Number.isFinite(parsed) ? parsed : null;

		setServiceCharges((previousCharges) =>
			previousCharges.map((charge, chargeIndex) => {
				if (chargeIndex !== index) return charge;
				const updatedCharge = { ...charge, [field]: nextValue };
				return { ...updatedCharge, ...calculateChargeValues(updatedCharge) };
			}),
		);
	};

	const handleSubmit = (event: SubmitEvent) => {
		event.preventDefault();
		handleSave();
	};

	const handleSave = async () => {
		if (!canSave || !period) return;

		const id = mode === "edit" && payment ? payment.id : null;

		setIsSubmitting(true);

		try {
			const paymentId = await onSave(id, period, parsedRentAmount, status);
			if (onSaveServiceCharges) {
				await onSaveServiceCharges(period, serviceCharges, paymentId);
			}
			onOpenChange(false);
		} catch {
			setErrorMessage(
				mode === "add"
					? t("errors.create.description")
					: t("errors.update.description"),
			);
			setErrorOpen(true);
			setIsSubmitting(false);
		}
	};

	const title = mode === "edit" ? t("editTitle") : t("addButton");

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[100vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription className="sr-only">{title}</DialogDescription>
				</DialogHeader>

				{isSubmitting ? (
					<div className="flex items-center justify-center py-8">
						<Loader2
							className="h-6 w-6 animate-spin text-muted-foreground"
							data-testid="rent-payment-save-loader"
						/>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="space-y-4">
							<div className="space-y-2">
								<label htmlFor="period" className="text-sm font-medium">
									{t("form.period")}
								</label>
								<MonthPicker
									id="period"
									value={period}
									onChange={setPeriod}
									disabledMonths={takenMonths}
									helperText={
										isPeriodInvalid ? t("form.errors.monthOccupied") : undefined
									}
									className="mt-2"
								/>
							</div>

							<div className="space-y-2">
								<label htmlFor="amount" className="text-sm font-medium">
									{t("rent")}
								</label>
								<div className="relative">
									<AmountInput
										id="amount"
										value={rentAmount}
										onChange={setRentAmount}
										className="text-base h-12 pr-16 mt-2"
										required
									/>
									<span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
										{CURRENCY_CODE}
									</span>
								</div>
							</div>

							{serviceCharges.length > 0 && (
								<div className="space-y-3">
									<div className="flex items-center gap-2">
										<p className="text-sm font-medium">{t("serviceCharges")}</p>
										<span
											className={cn(
												"inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
												areAllChargesFilled
													? "border-green-500/30 bg-green-500/10 text-green-600"
													: "border-amber-500/30 bg-amber-500/10 text-amber-600",
											)}
										>
											{filledChargesCount}/{serviceCharges.length}
										</span>
									</div>
									<div className="space-y-2.5">
										{serviceCharges.map((charge, index) => (
											<ServiceChargeCard
												key={charge.serviceId}
												charge={charge}
												readingErrorKey={getReadingError(charge)}
												onChange={(field, value) =>
													handleChargeChange(index, field, value)
												}
											/>
										))}
									</div>
								</div>
							)}

							{serviceCharges.length > 0 && (
								<div className="border-t border-border pt-4 space-y-2">
									<div className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">{t("rent")}</span>
										<span>
											{formatCurrency(
												Number.isNaN(parsedRentAmount) ? 0 : parsedRentAmount,
											)}
										</span>
									</div>
									<div className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">
											{t("serviceCharges")}
										</span>
										<span>{formatCurrency(serviceChargesTotal)}</span>
									</div>
									<div className="flex items-center justify-between border-t border-border pt-2">
										<span className="text-sm font-semibold">
											{t("totalWithServices")}
										</span>
										<span className="text-base font-bold text-primary">
											{formatCurrency(totalAmount)}
										</span>
									</div>
								</div>
							)}

							<fieldset className="space-y-2">
								<legend id="status-legend" className="text-sm font-medium">
									{t("form.status")}
								</legend>
								<div
									className="flex gap-4 mt-2"
									role="radiogroup"
									aria-labelledby="status-legend"
								>
									<label className="flex items-center gap-2 cursor-pointer">
										<input
											type="radio"
											name="status"
											value="pending"
											checked={status === "pending"}
											onChange={() => setStatus("pending")}
											className="h-4 w-4"
										/>
										<span className="text-sm">{t("form.statusPending")}</span>
									</label>
									<label className="flex items-center gap-2 cursor-pointer">
										<input
											type="radio"
											name="status"
											value="paid"
											checked={status === "paid"}
											onChange={() => setStatus("paid")}
											className="h-4 w-4"
										/>
										<span className="text-sm">{t("form.statusPaid")}</span>
									</label>
								</div>
							</fieldset>
						</div>

						<div className="flex gap-3">
							<Button
								type="button"
								size="lg"
								className="flex-1"
								disabled={!canSave}
								onClick={handleSave}
							>
								{t("form.save")}
							</Button>
							<Button
								type="button"
								variant="outline"
								size="lg"
								className="flex-1"
								onClick={() => onOpenChange(false)}
							>
								{t("form.cancel")}
							</Button>
						</div>
					</form>
				)}

				<ErrorDialog
					open={errorOpen}
					onOpenChange={setErrorOpen}
					title={
						mode === "add" ? t("errors.create.title") : t("errors.update.title")
					}
					description={errorMessage}
				/>
			</DialogContent>
		</Dialog>
	);
}
