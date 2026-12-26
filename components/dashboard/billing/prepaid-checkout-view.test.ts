import { describe, expect, it } from "vitest";
import type { BillingOrder } from "@/lib/sepay/types";
import { deriveCheckoutPhase } from "./prepaid-checkout-view";

const order: BillingOrder = {
	id: "order-1",
	plan: "quarterly",
	amountVnd: 300_000,
	qrUrl: "https://vietqr.app/img?acc=0000000001&bank=VPB",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
};

describe("deriveCheckoutPhase", () => {
	it("is empty when there is no order and nothing pending", () => {
		expect(deriveCheckoutPhase(null, null)).toEqual({ type: "empty" });
	});

	it("is preparing when a switch starts without an order", () => {
		expect(
			deriveCheckoutPhase(null, { type: "switch", plan: "quarterly" }),
		).toEqual({
			type: "preparing",
			plan: "quarterly",
		});
	});

	it("is ready with the order plan when idle with an order", () => {
		expect(deriveCheckoutPhase(order, null)).toEqual({
			type: "ready",
			order,
			plan: "quarterly",
		});
	});

	it("is updating with the target plan when switching an order", () => {
		expect(
			deriveCheckoutPhase(order, { type: "switch", plan: "yearly" }),
		).toEqual({
			type: "updating",
			order,
			plan: "yearly",
		});
	});

	it("is cancelling with the order plan when cancelling", () => {
		expect(deriveCheckoutPhase(order, { type: "cancel" })).toEqual({
			type: "cancelling",
			order,
			plan: "quarterly",
		});
	});

	it("is empty when cancel is pending after the order was cleared", () => {
		expect(deriveCheckoutPhase(null, { type: "cancel" })).toEqual({
			type: "empty",
		});
	});
});
