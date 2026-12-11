import { useState } from "react";
import type { PaymentRecord } from "@/components/dashboard/rent-payments/types";

type RoomDialog =
	| { type: "payment"; mode: "add" | "edit"; payment?: PaymentRecord }
	| { type: "deletePayment"; payment: PaymentRecord }
	| { type: "addTenant" }
	| { type: "removeTenant" }
	| { type: "editRoom" }
	| { type: "deleteRoom" }
	| { type: "upgradePlan" };

export function useRoomDialogs() {
	const [dialog, setDialog] = useState<RoomDialog | null>(null);

	const open = (next: RoomDialog) => setDialog(next);
	const close = () => setDialog(null);

	return { dialog, open, close };
}
