import { describe, expect, it } from "vitest";
import {
	type ChargeCalculationInput,
	calculateChargeValues,
	hasLowerCurrentReading,
	hasMissingMeterReading,
} from "./service-charges";

function charge(
	overrides: Partial<ChargeCalculationInput> = {},
): ChargeCalculationInput {
	return { pricingType: "variable", ...overrides };
}

describe("calculateChargeValues", () => {
	it("uses the flat amount without usage", () => {
		expect(
			calculateChargeValues(
				charge({ pricingType: "flat", flatAmount: 500, usage: 100 }),
			),
		).toEqual({ usage: null, total: 500 });
	});

	it("treats a missing flat amount as zero", () => {
		expect(calculateChargeValues(charge({ pricingType: "flat" }))).toEqual({
			usage: null,
			total: 0,
		});
	});

	it("uses the recorded usage for non-metered services", () => {
		expect(calculateChargeValues(charge({ usage: 120, unitPrice: 3 }))).toEqual(
			{ usage: 120, total: 360 },
		);
	});

	it("treats missing usage as zero total", () => {
		expect(calculateChargeValues(charge({ unitPrice: 3 }))).toEqual({
			usage: null,
			total: 0,
		});
	});

	it("derives usage from the meter readings", () => {
		expect(
			calculateChargeValues(
				charge({
					isMetered: true,
					previousReading: 100,
					currentReading: 140,
					unitPrice: 2,
					usage: 999,
				}),
			),
		).toEqual({ usage: 40, total: 80 });
	});

	it("returns no usage when the previous reading is missing", () => {
		expect(
			calculateChargeValues(
				charge({ isMetered: true, currentReading: 140, unitPrice: 2 }),
			),
		).toEqual({ usage: null, total: 0 });
	});

	it("returns no usage when the current reading is missing", () => {
		expect(
			calculateChargeValues(
				charge({ isMetered: true, previousReading: 100, unitPrice: 2 }),
			),
		).toEqual({ usage: null, total: 0 });
	});
});

describe("hasMissingMeterReading", () => {
	it("flags a metered charge with a missing current reading", () => {
		expect(
			hasMissingMeterReading(charge({ isMetered: true, previousReading: 100 })),
		).toBe(true);
	});

	it("flags a metered charge with a missing previous reading", () => {
		expect(
			hasMissingMeterReading(charge({ isMetered: true, currentReading: 100 })),
		).toBe(true);
	});

	it("ignores non-metered charges", () => {
		expect(hasMissingMeterReading(charge({}))).toBe(false);
	});
});

describe("hasLowerCurrentReading", () => {
	it("flags a metered charge whose current reading is lower", () => {
		expect(
			hasLowerCurrentReading(
				charge({
					isMetered: true,
					previousReading: 100,
					currentReading: 90,
				}),
			),
		).toBe(true);
	});

	it("allows equal readings", () => {
		expect(
			hasLowerCurrentReading(
				charge({
					isMetered: true,
					previousReading: 100,
					currentReading: 100,
				}),
			),
		).toBe(false);
	});

	it("ignores non-metered charges", () => {
		expect(
			hasLowerCurrentReading(
				charge({ previousReading: 100, currentReading: 90 }),
			),
		).toBe(false);
	});
});
