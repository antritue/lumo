"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { PrepaidBillingDialog } from "@/components/dashboard/billing/prepaid-billing-dialog";
import { DeleteRentPaymentDialog } from "@/components/dashboard/rent-payments/delete-rent-payment-dialog";
import type { PaymentStatus } from "@/components/dashboard/rent-payments/types";
import { UpsertRentPaymentDialog } from "@/components/dashboard/rent-payments/upsert-rent-payment-dialog";
import { DeactivateTenantDialog } from "@/components/dashboard/tenants/deactivate-tenant-dialog";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { UpsertTenantDialog } from "@/components/dashboard/tenants/upsert-tenant-dialog";
import { getRoomTenantState } from "@/components/dashboard/tenants/utils";
import { TOUR_PAYMENT_DIALOG_CLASSES } from "@/components/dashboard/tour/tour-layout";
import { useTourPaymentStep } from "@/components/dashboard/tour/use-tour-payment-step";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { DeleteRoomDialog } from "./delete-room-dialog";
import { RoomDetailHeader } from "./room-detail-header";
import { RoomDetailsSummary } from "./room-details-summary";
import { RoomPaymentsSection } from "./room-payments-section";
import { RoomServicesSection } from "./room-services-section";
import { useRoomsStore } from "./store";
import type { Room } from "./types";
import { UpsertRoomDialog } from "./upsert-room-dialog";
import { useRoomDialogs } from "./use-room-dialogs";
import { useRoomPayments } from "./use-room-payments";

interface RoomDetailProps {
	room: Room;
}

export function RoomDetail({ room }: RoomDetailProps) {
	const router = useRouter();
	const updateRoom = useRoomsStore((state) => state.updateRoom);
	const deleteRoom = useRoomsStore((state) => state.deleteRoom);
	const tenants = useTenantsStore((state) => state.tenants);
	const tenantRequest = useTenantsStore((state) => state.tenantRequest);
	const fetchTenantByRoomId = useTenantsStore(
		(state) => state.fetchTenantByRoomId,
	);
	const createTenant = useTenantsStore((state) => state.createTenant);
	const deactivateTenant = useTenantsStore((state) => state.deactivateTenant);

	const tenantState = getRoomTenantState(tenants, tenantRequest, room.id);
	const tenant = tenantState.type === "occupied" ? tenantState.tenant : null;
	const paymentPayer = {
		tenantId: tenant?.id ?? null,
		name: tenant?.fullName ?? null,
	};

	const { dialog, open: openDialog, close: closeDialog } = useRoomDialogs();

	const t = useTranslations("app.rentPayments");

	const isPaymentLocked = room.paymentLocked === true;
	const handleAddPayment = isPaymentLocked
		? () => openDialog({ type: "upgradePlan" })
		: () => openDialog({ type: "payment", mode: "add" });

	const {
		rentPayments,
		handleSavePayment,
		handleDeletePayment,
		handleToggleStatus,
		togglingPaymentId,
		toggleStatusError,
		dismissToggleStatusError,
		isPaymentsLoading,
		isPaymentsFetchFailed,
		retryFetchPayments,
		serviceChargesByPeriod,
		chargesInitialized,
		updateServiceCharges,
		defaultCharges,
	} = useRoomPayments(room.id, paymentPayer);

	const { onSaved, isPaymentStepActive: isTourPaymentStep } =
		useTourPaymentStep({
			room,
			openDialog,
			closeDialog,
			rentPayments,
		});

	const retryFetchTenant = () => {
		fetchTenantByRoomId(room.id);
	};

	const handleSaveRoom = async (
		id: string | null,
		name: string,
		monthlyRent: number | null,
		notes: string | null,
	) => {
		if (id) {
			await updateRoom(id, name, monthlyRent, notes);
		}
		closeDialog();
	};

	const handleConfirmDeleteRoom = async (id: string) => {
		await deleteRoom(id);
		closeDialog();
		router.push("/dashboard/properties");
	};

	const handleConfirmDeletePayment = async (id: string) => {
		await handleDeletePayment(id);
		closeDialog();
	};

	const handleSaveAndClose = async (
		id: string | null,
		period: string,
		rentAmount: number,
		status: PaymentStatus,
	): Promise<string> => {
		const paymentId = await handleSavePayment(id, period, rentAmount, status);
		onSaved();
		closeDialog();
		return paymentId;
	};

	const upsertPayment = dialog?.type === "payment" ? dialog : null;
	const deletingPayment =
		dialog?.type === "deletePayment" ? dialog.payment : null;

	const initialServiceCharges =
		upsertPayment?.mode === "edit" && upsertPayment.payment
			? (serviceChargesByPeriod[upsertPayment.payment.period] ?? defaultCharges)
			: defaultCharges;

	return (
		<div className="space-y-8">
			<RoomDetailHeader
				room={room}
				isVacant={tenantState.type === "vacant"}
				onEdit={() => openDialog({ type: "editRoom" })}
				onDelete={() => openDialog({ type: "deleteRoom" })}
			/>

			<RoomDetailsSummary
				tenantState={tenantState}
				notes={room.notes}
				onAddTenant={() => openDialog({ type: "addTenant" })}
				onRemoveTenant={() => openDialog({ type: "removeTenant" })}
				onRetryTenant={retryFetchTenant}
			/>

			<RoomServicesSection roomId={room.id} propertyId={room.propertyId} />

			<RoomPaymentsSection
				payments={rentPayments}
				onAdd={handleAddPayment}
				onEdit={(payment) =>
					openDialog({ type: "payment", mode: "edit", payment })
				}
				onDelete={(payment) => openDialog({ type: "deletePayment", payment })}
				onToggleStatus={handleToggleStatus}
				togglingPaymentId={togglingPaymentId}
				isPaymentsLoading={isPaymentsLoading}
				isPaymentsFetchFailed={isPaymentsFetchFailed}
				onRetryPayments={retryFetchPayments}
				serviceChargesByPeriod={serviceChargesByPeriod}
				isChargesLoaded={chargesInitialized}
				isPaymentLocked={isPaymentLocked}
			/>

			{upsertPayment && (
				<UpsertRentPaymentDialog
					mode={upsertPayment.mode}
					payment={upsertPayment.payment}
					open={true}
					onOpenChange={(open) => {
						if (!open) {
							closeDialog();
						}
					}}
					onSave={handleSaveAndClose}
					defaultAmount={room.monthlyRent}
					existingPayments={rentPayments}
					initialServiceCharges={initialServiceCharges}
					serviceChargesByPeriod={serviceChargesByPeriod}
					onSaveServiceCharges={updateServiceCharges}
					isPaymentLocked={isPaymentLocked}
					contentClassName={
						isTourPaymentStep ? TOUR_PAYMENT_DIALOG_CLASSES : undefined
					}
				/>
			)}

			{deletingPayment && (
				<DeleteRentPaymentDialog
					payment={deletingPayment}
					open={true}
					onOpenChange={(open) => {
						if (!open) {
							closeDialog();
						}
					}}
					onConfirm={handleConfirmDeletePayment}
				/>
			)}

			<UpsertRoomDialog
				mode="edit"
				room={room}
				open={dialog?.type === "editRoom"}
				onOpenChange={closeDialog}
				onSave={handleSaveRoom}
			/>

			<UpsertTenantDialog
				mode="add"
				room={{ type: "fixed", room }}
				open={dialog?.type === "addTenant"}
				onOpenChange={closeDialog}
				onSave={createTenant}
			/>

			<DeactivateTenantDialog
				tenant={tenant}
				open={dialog?.type === "removeTenant"}
				onOpenChange={closeDialog}
				onConfirm={deactivateTenant}
			/>

			<DeleteRoomDialog
				room={room}
				open={dialog?.type === "deleteRoom"}
				onOpenChange={closeDialog}
				onDelete={handleConfirmDeleteRoom}
			/>

			<PrepaidBillingDialog
				open={dialog?.type === "upgradePlan"}
				onOpenChange={closeDialog}
			/>

			<ErrorDialog
				open={toggleStatusError}
				onOpenChange={dismissToggleStatusError}
				title={t("errors.toggleStatus.title")}
				description={t("errors.toggleStatus.description")}
			/>
		</div>
	);
}
