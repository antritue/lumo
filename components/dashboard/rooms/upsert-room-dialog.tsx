"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { type SubmitEvent, useEffect, useState } from "react";
import { AmountInput } from "@/components/shared/amount-input";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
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

	const [roomName, setRoomName] = useState("");
	const [monthlyRent, setMonthlyRent] = useState("");
	const [notes, setNotes] = useState("");
	const [isBulk, setIsBulk] = useState(false);
	const [bulkCount, setBulkCount] = useState("");

	const [errorOpen, setErrorOpen] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		if (open) {
			setIsSubmitting(false);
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

			setIsSubmitting(true);

			try {
				await onSaveBulk(bulkRoomCount, rentValue);
				onOpenChange(false);
			} catch {
				setErrorMessage(t("errors.bulkCreate.description"));
				setErrorOpen(true);
				setIsSubmitting(false);
			}
			return;
		}

		const trimmedName = roomName.trim();
		if (!trimmedName) return;

		setIsSubmitting(true);

		try {
			const id = mode === "edit" && room ? room.id : null;
			const notesValue = notes.trim() || null;
			await onSave(id, trimmedName, rentValue, notesValue);
			onOpenChange(false);
		} catch {
			setErrorMessage(
				mode === "add"
					? t("errors.create.description")
					: t("errors.update.description"),
			);
			setErrorOpen(true);
			setIsSubmitting(false);
		}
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
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription className="sr-only">{title}</DialogDescription>
				</DialogHeader>

				{isSubmitting ? (
					<div className="flex items-center justify-center py-8">
						<Loader2
							className="h-6 w-6 animate-spin text-muted-foreground"
							data-testid="room-upsert-loader"
						/>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="space-y-6">
						{mode === "add" && (
							<RoomModeSwitch
								bulk={isBulk}
								onBulkChange={(next) => {
									setIsBulk(next);
									setErrorOpen(false);
								}}
							/>
						)}

						<div className="space-y-4">
							{isBulkMode ? (
								<div className="space-y-2">
									<label htmlFor="roomCount" className="text-sm font-medium">
										{t("bulkCountLabel")}
									</label>
									<Input
										id="roomCount"
										type="text"
										inputMode="numeric"
										value={bulkCount}
										onChange={(e) =>
											setBulkCount(e.target.value.replace(/\D/g, ""))
										}
										placeholder={t("bulkCountPlaceholder")}
										className="text-base h-12 mt-2"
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
								</div>
							) : (
								<div className="space-y-2">
									<label htmlFor="roomName" className="text-sm font-medium">
										{t("name")}
									</label>
									<Input
										id="roomName"
										type="text"
										value={roomName}
										onChange={(e) => setRoomName(e.target.value)}
										placeholder={t("inputPlaceholder")}
										className="text-base h-12 mt-2"
										autoFocus
										required
									/>
								</div>
							)}
						</div>

						<div className="space-y-4">
							<div className="space-y-2">
								<label htmlFor="monthlyRent" className="text-sm font-medium">
									{t("rentPlaceholder")}
									<span className="text-muted-foreground font-normal ml-1">
										({t("optional")})
									</span>
								</label>
								<div className="relative">
									<AmountInput
										id="monthlyRent"
										value={monthlyRent}
										onChange={setMonthlyRent}
										className="text-base h-12 pr-16 mt-2"
									/>
									<span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
										{CURRENCY_CODE}
									</span>
								</div>
							</div>

							{!isBulkMode && (
								<div className="space-y-2">
									<label htmlFor="notes" className="text-sm font-medium">
										{t("details.notes")}
										<span className="text-muted-foreground font-normal ml-1">
											({t("optional")})
										</span>
									</label>
									<Textarea
										id="notes"
										value={notes}
										onChange={(e) => setNotes(e.target.value)}
										className="text-base min-h-25 resize-none mt-2"
										rows={4}
									/>
								</div>
							)}
						</div>

						<div className="flex gap-3">
							<Button
								type="submit"
								size="lg"
								className="flex-1"
								disabled={!canSubmit}
							>
								{submitLabel}
							</Button>
							<Button
								type="button"
								variant="outline"
								size="lg"
								className="flex-1"
								onClick={() => onOpenChange(false)}
							>
								{t("cancel")}
							</Button>
						</div>
					</form>
				)}

				<ErrorDialog
					open={errorOpen}
					onOpenChange={setErrorOpen}
					title={errorTitle}
					description={errorMessage}
				/>
			</DialogContent>
		</Dialog>
	);
}
