"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { subscribeToOrderUpdates } from "@/lib/sepay/realtime";
import { PaymentConfirmedDialog } from "./payment-confirmed-dialog";
import { useBillingStore } from "./store";

function usePendingOrderSync(orderId: string | null) {
	const refreshStatus = useBillingStore((s) => s.refreshStatus);

	useEffect(() => {
		if (!orderId) {
			return;
		}

		return subscribeToOrderUpdates(orderId, () => {
			void refreshStatus();
		});
	}, [orderId, refreshStatus]);
}

export function PaymentWatcher() {
	const hasUser = useAuthStore((s) => Boolean(s.user));
	const pendingOrderId = useBillingStore((s) => s.pendingOrder?.id ?? null);
	const paymentConfirmation = useBillingStore((s) => s.paymentConfirmation);
	const acknowledgePaymentConfirmation = useBillingStore(
		(s) => s.acknowledgePaymentConfirmation,
	);

	usePendingOrderSync(hasUser ? pendingOrderId : null);

	return (
		<PaymentConfirmedDialog
			open={paymentConfirmation !== null}
			onOpenChange={(open) => {
				if (!open) {
					acknowledgePaymentConfirmation();
				}
			}}
			paidThrough={paymentConfirmation?.paidThrough ?? null}
		/>
	);
}
