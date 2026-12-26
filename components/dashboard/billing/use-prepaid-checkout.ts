import { useCallback, useEffect, useRef, useState } from "react";
import type { PrepaidPlan } from "@/lib/constants";
import {
	type CheckoutAction,
	deriveCheckoutPhase,
} from "./prepaid-checkout-view";
import { useBillingStore } from "./store";

const DEFAULT_PLAN: PrepaidPlan = "quarterly";

type CheckoutErrorType = "start" | "cancel";

export function usePrepaidCheckout(open: boolean) {
	const order = useBillingStore((s) => s.pendingOrder);
	const confirmation = useBillingStore((s) => s.paymentConfirmation);
	const startCheckout = useBillingStore((s) => s.startCheckout);
	const cancelPendingOrder = useBillingStore((s) => s.cancelPendingOrder);
	const fetchStatus = useBillingStore((s) => s.fetchStatus);

	const [pendingAction, setPendingAction] = useState<CheckoutAction | null>(
		null,
	);
	const [errorType, setErrorType] = useState<CheckoutErrorType | null>(null);

	const sessionRef = useRef(0);
	const bootstrappedRef = useRef(false);

	const runCheckout = useCallback(
		async (plan: PrepaidPlan) => {
			const session = sessionRef.current;
			const isCurrent = () => sessionRef.current === session;
			setPendingAction({ type: "switch", plan });
			try {
				await startCheckout(plan);
			} catch {
				if (isCurrent()) {
					setErrorType("start");
				}
			} finally {
				if (isCurrent()) {
					setPendingAction(null);
				}
			}
		},
		[startCheckout],
	);

	useEffect(() => {
		if (!open) {
			sessionRef.current += 1;
			bootstrappedRef.current = false;
			setPendingAction(null);
			setErrorType(null);
			return;
		}

		setErrorType(null);
		if (bootstrappedRef.current) {
			return;
		}
		bootstrappedRef.current = true;

		const session = ++sessionRef.current;
		const isCurrent = () => sessionRef.current === session;

		const bootstrap = async () => {
			let state = useBillingStore.getState();
			if (state.paymentConfirmation) {
				return;
			}

			if (!state.status) {
				await fetchStatus();
				state = useBillingStore.getState();
				if (!isCurrent() || !state.status) {
					return;
				}
			}

			if (state.pendingOrder || state.paymentConfirmation) {
				return;
			}

			await runCheckout(DEFAULT_PLAN);
		};

		void bootstrap();
	}, [open, fetchStatus, runCheckout]);

	const choosePlan = (plan: PrepaidPlan) => {
		if (pendingAction) {
			return;
		}
		void runCheckout(plan);
	};

	const cancelOrder = async (): Promise<boolean> => {
		if (pendingAction) {
			return false;
		}
		const session = sessionRef.current;
		const isCurrent = () => sessionRef.current === session;
		setPendingAction({ type: "cancel" });
		try {
			await cancelPendingOrder();
			return isCurrent();
		} catch {
			if (isCurrent()) {
				setErrorType("cancel");
			}
			return false;
		} finally {
			if (isCurrent()) {
				setPendingAction(null);
			}
		}
	};

	const dismissError = () => {
		setErrorType(null);
	};

	return {
		phase: deriveCheckoutPhase(order, pendingAction),
		errorType,
		confirmation,
		choosePlan,
		cancelOrder,
		dismissError,
	};
}
