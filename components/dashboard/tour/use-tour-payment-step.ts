import { useEffect } from "react";
import type { PaymentRecord } from "@/components/dashboard/rent-payments/types";
import type { Room } from "@/components/dashboard/rooms/types";
import type { RoomDialog } from "@/components/dashboard/rooms/use-room-dialogs";
import { DEMO_ROOM_IDS } from "@/lib/constants";
import {
	getTourStep,
	hasTourRoomPaymentThisMonth,
	type TourStepKey,
	useTourStore,
} from "./store";

interface UseTourPaymentStepOptions {
	room: Room;
	openDialog: (dialog: RoomDialog) => void;
	closeDialog: () => void;
	rentPayments: PaymentRecord[];
}

export function useTourPaymentStep({
	room,
	openDialog,
	closeDialog,
	rentPayments,
}: UseTourPaymentStepOptions) {
	const tourStep: TourStepKey | null = useTourStore((state) =>
		state.status === "active" ? getTourStep(state.stepIndex).key : null,
	);
	const nextStep = useTourStore((state) => state.next);

	const isDemoTourRoom =
		room.id === DEMO_ROOM_IDS.room103 && room.paymentLocked !== true;
	const isPaymentStepActive = isDemoTourRoom && tourStep === "payment";
	const hasPaymentThisMonth = hasTourRoomPaymentThisMonth(rentPayments);

	useEffect(() => {
		if (!isPaymentStepActive || hasPaymentThisMonth) return;
		openDialog({ type: "payment", mode: "add" });
		return () => closeDialog();
	}, [isPaymentStepActive, hasPaymentThisMonth, openDialog, closeDialog]);

	const onSaved = () => {
		if (isPaymentStepActive) nextStep();
	};

	return { onSaved, isPaymentStepActive };
}
