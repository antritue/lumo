import type { ServiceCharge } from "./types";

export type ChargeCalculationInput = Pick<
	ServiceCharge,
	| "pricingType"
	| "flatAmount"
	| "usage"
	| "unitPrice"
	| "isMetered"
	| "previousReading"
	| "currentReading"
>;

export function calculateChargeValues(charge: ChargeCalculationInput): {
	usage: number | null;
	total: number;
} {
	if (charge.pricingType === "flat") {
		return { usage: null, total: charge.flatAmount ?? 0 };
	}

	let usage: number | null;
	if (!charge.isMetered) {
		usage = charge.usage ?? null;
	} else if (charge.previousReading == null || charge.currentReading == null) {
		usage = null;
	} else {
		usage = charge.currentReading - charge.previousReading;
	}

	const total = (usage ?? 0) * (charge.unitPrice ?? 0);
	return { usage, total };
}

export function isMeteredVariableCharge(
	charge: ChargeCalculationInput,
): boolean {
	return charge.pricingType === "variable" && charge.isMetered === true;
}

export function hasMissingMeterReading(
	charge: ChargeCalculationInput,
): boolean {
	return (
		isMeteredVariableCharge(charge) &&
		(charge.previousReading == null || charge.currentReading == null)
	);
}

export function hasLowerCurrentReading(
	charge: ChargeCalculationInput,
): boolean {
	return (
		isMeteredVariableCharge(charge) &&
		charge.previousReading != null &&
		charge.currentReading != null &&
		charge.currentReading < charge.previousReading
	);
}
