"use client";

import { useTranslations } from "next-intl";
import { type SubmitEvent, useEffect, useState } from "react";
import { AmountInput } from "@/components/shared/amount-input";
import { DialogActions } from "@/components/shared/dialog-actions";
import { DialogFormField } from "@/components/shared/dialog-form-field";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { useDialogSubmission } from "@/components/shared/use-dialog-submission";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CURRENCY_CODE, MAX_BULK_ROOM_COUNT } from "@/lib/constants";
import { parseBulkCount } from "@/lib/rooms";
import { RoomModeSwitch } from "./room-mode-switch";
import type { Room } from "./types";

interface UpsertRoomDialogProps {
	mode: "add" | "edit";
	room?: Room;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (
		id: string | null,
		name: string,
		monthlyRent: number | null,
		notes: string | null,
	) => Promise<void>;
	nextRoomNumber?: number;
	onSaveBulk?: (count: number, monthlyRent: number | null) => Promise<void>;
}

export function UpsertRoomDialog({
	mode,
	room,
	open,
	onOpenChange,
	onSave,
	nextRoomNumber,
	onSaveBulk,
}: UpsertRoomDialogProps) {
	const t = useTranslations("app.rooms");
	const sharedT = useTranslations("app.shared.dialog");

	const [roomName, setRoomName] = useState("");
	const [monthlyRent, setMonthlyRent] = useState("");
	const [notes, setNotes] = useState("");
	const [isBulk, setIsBulk] = useState(false);
	const [bulkCount, setBulkCount] = useState("");

	const [errorOpen, setErrorOpen] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const { isSubmitting, execute, handleOpenChange } = useDialogSubmission(
		open,
		onOpenChange,
	);

	useEffect(() => {
		if (open) {
			setErrorOpen(false);
			setErrorMessage("");
			setIsBulk(false);
			setBulkCount("");
		}
		if (mode === "edit" && room) {
			setRoomName(room.name);
			setMonthlyRent(room.monthlyRent ? String(room.monthlyRent) : "");
			setNotes(room.notes || "");
		} else {
			setRoomName("");
			setMonthlyRent("");
			setNotes("");
		}
	}, [mode, room, open]);

	const isBulkMode = mode === "add" && isBulk;
	const bulkRoomCount = parseBulkCount(bulkCount);
	const bulkStart = nextRoomNumber ?? 1;

	const handleSubmit = async (e: SubmitEvent) => {
		e.preventDefault();

		const rentValue = monthlyRent.trim()
			? Number.parseFloat(monthlyRent)
			: null;

		if (isBulkMode) {
			if (bulkRoomCount === null || !onSaveBulk) return;
			const saveBulk = onSaveBulk;

			await execute(() => saveBulk(bulkRoomCount, rentValue), {
				onError: () => {
					setErrorMessage(t("errors.bulkCreate.description"));
					setErrorOpen(true);
				},
			});
			return;
		}

		const trimmedName = roomName.trim();
		if (!trimmedName) return;

		await execute(
			async () => {
				const id = mode === "edit" && room ? room.id : null;
				const notesValue = notes.trim() || null;
				await onSave(id, trimmedName, rentValue, notesValue);
			},
			{
				onError: () => {
					setErrorMessage(
						mode === "add"
							? t("errors.create.description")
							: t("errors.update.description"),
					);
					setErrorOpen(true);
				},
			},
		);
	};

	const title = mode === "edit" ? t("editTitle") : t("addButton");

	let submitLabel = t("addButton");
	if (mode === "edit") {
		submitLabel = t("saveButton");
	} else if (isBulkMode) {
		submitLabel =
			bulkRoomCount === null
				? t("bulkSubmitEmpty")
				: t("bulkSubmit", { count: bulkRoomCount });
	}

	let errorTitle = t("errors.create.title");
	if (mode === "edit") {
		errorTitle = t("errors.update.title");
	} else if (isBulkMode) {
		errorTitle = t("errors.bulkCreate.title");
	}

	const canSubmit = isBulkMode
		? bulkRoomCount !== null && !!onSaveBulk
		: !!roomName.trim();

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent aria-busy={isSubmitting || undefined}>
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
					</DialogHeader>

					<form onSubmit={handleSubmit} className="space-y-6">
						{mode === "add" && (
							<RoomModeSwitch
								bulk={isBulk}
								disabled={isSubmitting}
								onBulkChange={(next) => {
									setIsBulk(next);
									setErrorOpen(false);
								}}
							/>
						)}

						<div className="space-y-4">
							{isBulkMode ? (
								<DialogFormField id="roomCount" label={t("bulkCountLabel")}>
									<Input
										id="roomCount"
										type="text"
										inputMode="numeric"
										value={bulkCount}
										onChange={(e) =>
											setBulkCount(e.target.value.replace(/\D/g, ""))
										}
										disabled={isSubmitting}
										placeholder={t("bulkCountPlaceholder")}
										className="text-base h-12"
										aria-describedby="roomCountHelper"
									/>
									<p
										id="roomCountHelper"
										className="text-xs text-muted-foreground"
									>
										{bulkRoomCount !== null
											? t("bulkNameHelper", {
													count: bulkRoomCount,
													start: bulkStart,
													end: bulkStart + bulkRoomCount - 1,
												})
											: t("bulkMaxHint", { max: MAX_BULK_ROOM_COUNT })}
									</p>
								</DialogFormField>
							) : (
								<DialogFormField id="roomName" label={t("name")}>
									<Input
										id="roomName"
										type="text"
										value={roomName}
										onChange={(e) => setRoomName(e.target.value)}
										disabled={isSubmitting}
										placeholder={t("inputPlaceholder")}
										className="text-base h-12"
										required
									/>
								</DialogFormField>
							)}
						</div>

						<div className="space-y-4">
							<DialogFormField
								id="monthlyRent"
								label={t("rentPlaceholder")}
								optionalLabel={t("optional")}
							>
								<div className="relative">
									<AmountInput
										id="monthlyRent"
										value={monthlyRent}
										onChange={setMonthlyRent}
										disabled={isSubmitting}
										className="text-base h-12 pr-16"
									/>
									<span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
										{CURRENCY_CODE}
									</span>
								</div>
							</DialogFormField>

							{!isBulkMode && (
								<DialogFormField
									id="notes"
									label={t("details.notes")}
									optionalLabel={t("optional")}
								>
									<Textarea
										id="notes"
										value={notes}
										onChange={(e) => setNotes(e.target.value)}
										disabled={isSubmitting}
										className="text-base min-h-25 resize-none"
										rows={4}
									/>
								</DialogFormField>
							)}
						</div>

						<DialogActions
							primaryLabel={submitLabel}
							pendingLabel={
								mode === "edit" ? sharedT("saving") : sharedT("adding")
							}
							cancelLabel={t("cancel")}
							isSubmitting={isSubmitting}
							primaryDisabled={!canSubmit}
							onCancel={() => handleOpenChange(false)}
						/>
					</form>
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorOpen}
				onOpenChange={setErrorOpen}
				title={errorTitle}
				description={errorMessage}
			/>
		</>
	);
}
