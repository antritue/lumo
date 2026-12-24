import type { PrepaidPlan } from "@/lib/constants";
import type { BillingOrder } from "@/lib/sepay/types";

export type CheckoutAction =
	| { type: "switch"; plan: PrepaidPlan }
	| { type: "cancel" };

export type CheckoutPhase =
	| { type: "empty" }
	| { type: "preparing"; plan: PrepaidPlan }
	| { type: "ready"; order: BillingOrder; plan: PrepaidPlan }
	| { type: "updating"; order: BillingOrder; plan: PrepaidPlan }
	| { type: "cancelling"; order: BillingOrder; plan: PrepaidPlan };

export function deriveCheckoutPhase(
	order: BillingOrder | null,
	pendingAction: CheckoutAction | null,
): CheckoutPhase {
	if (!order) {
		return pendingAction?.type === "switch"
			? { type: "preparing", plan: pendingAction.plan }
			: { type: "empty" };
	}

	if (pendingAction?.type === "cancel") {
		return { type: "cancelling", order, plan: order.plan };
	}

	if (pendingAction?.type === "switch") {
		return { type: "updating", order, plan: pendingAction.plan };
	}

	return { type: "ready", order, plan: order.plan };
}
