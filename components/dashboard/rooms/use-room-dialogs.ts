import { useCallback, useState } from "react";
import type { PaymentRecord } from "@/components/dashboard/rent-payments/types";

export type RoomDialog =
	| { type: "payment"; mode: "add" | "edit"; payment?: PaymentRecord }
	| { type: "deletePayment"; payment: PaymentRecord }
	| { type: "addTenant" }
	| { type: "removeTenant" }
	| { type: "editRoom" }
	| { type: "deleteRoom" }
	| { type: "upgradePlan" };

export function useRoomDialogs() {
	const [dialog, setDialog] = useState<RoomDialog | null>(null);

	const open = useCallback((next: RoomDialog) => setDialog(next), []);
	const close = useCallback(() => setDialog(null), []);

	return { dialog, open, close };
}
