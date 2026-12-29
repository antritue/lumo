"use client";

import { useTranslations } from "next-intl";
import { type SubmitEvent, useEffect, useState } from "react";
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
import { isValidEmail } from "@/lib/utils";
import { RoomOccupiedError } from "./store";
import { TenantRoomField, type TenantRoomSource } from "./tenant-room-field";
import type { Tenant, TenantInput } from "./types";

interface UpsertTenantDialogProps {
	mode: "add" | "edit";
	tenant?: Tenant;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (input: TenantInput) => Promise<void>;
	room: TenantRoomSource;
}

type ErrorKind = "create" | "update" | "roomOccupied" | null;

export function UpsertTenantDialog({
	mode,
	tenant,
	open,
	onOpenChange,
	onSave,
	room,
}: UpsertTenantDialogProps) {
	const t = useTranslations("app.tenants");
	const sharedT = useTranslations("app.shared.dialog");

	const [fullName, setFullName] = useState("");
	const [roomId, setRoomId] = useState("");
	const [phone, setPhone] = useState("");
	const [email, setEmail] = useState("");
	const [notes, setNotes] = useState("");
	const [errorKind, setErrorKind] = useState<ErrorKind>(null);
	const { isSubmitting, execute, handleOpenChange } = useDialogSubmission(
		open,
		onOpenChange,
	);

	useEffect(() => {
		if (open) {
			setErrorKind(null);
		}
		if (mode === "edit" && tenant) {
			setFullName(tenant.fullName);
			setRoomId(tenant.roomId ?? "");
			setPhone(tenant.phone ?? "");
			setEmail(tenant.email ?? "");
			setNotes(tenant.notes ?? "");
		} else {
			setFullName("");
			setRoomId("");
			setPhone("");
			setEmail("");
			setNotes("");
		}
	}, [mode, tenant, open]);

	const trimmedEmail = email.trim();
	const emailIsValid = trimmedEmail === "" || isValidEmail(trimmedEmail);
	const canSubmit = fullName.trim().length > 0 && emailIsValid;
	const emailErrorId = "tenantEmail-error";

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		const trimmedName = fullName.trim();
		if (!trimmedName || !emailIsValid) return;

		await execute(
			() =>
				onSave({
					fullName: trimmedName,
					roomId: room.type === "fixed" ? room.room.id : roomId || null,
					phone: phone.trim() || null,
					email: trimmedEmail || null,
					notes: notes.trim() || null,
				}),
			{
				onError: (error) => {
					setErrorKind(
						error instanceof RoomOccupiedError
							? "roomOccupied"
							: mode === "edit"
								? "update"
								: "create",
					);
				},
			},
		);
	};

	const title = mode === "edit" ? t("editTitle") : t("addButton");

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent aria-busy={isSubmitting || undefined}>
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
					</DialogHeader>

					<form onSubmit={handleSubmit} className="space-y-5">
						<DialogFormField id="tenantName" label={t("form.name")}>
							<Input
								id="tenantName"
								type="text"
								value={fullName}
								onChange={(event) => setFullName(event.target.value)}
								placeholder={t("form.namePlaceholder")}
								disabled={isSubmitting}
								className="text-base h-12"
								required
							/>
						</DialogFormField>

						<TenantRoomField
							source={room}
							value={roomId}
							onChange={setRoomId}
							currentRoomId={tenant?.roomId}
							disabled={isSubmitting}
						/>

						<div className="flex items-center gap-3 pt-1">
							<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								{t("form.contactDetails")}
							</span>
							<div className="h-px flex-1 bg-border" />
						</div>

						<DialogFormField
							id="tenantPhone"
							label={t("form.phone")}
							optionalLabel={t("form.optional")}
						>
							<Input
								id="tenantPhone"
								type="tel"
								value={phone}
								onChange={(event) => setPhone(event.target.value)}
								placeholder={t("form.phonePlaceholder")}
								disabled={isSubmitting}
								className="text-base h-12"
							/>
						</DialogFormField>

						<DialogFormField
							id="tenantEmail"
							label={t("form.email")}
							optionalLabel={t("form.optional")}
							error={!emailIsValid ? t("form.emailInvalid") : undefined}
							errorId={emailErrorId}
						>
							<Input
								id="tenantEmail"
								type="email"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								placeholder={t("form.emailPlaceholder")}
								disabled={isSubmitting}
								aria-invalid={!emailIsValid}
								aria-describedby={emailIsValid ? undefined : emailErrorId}
								className="text-base h-12"
							/>
						</DialogFormField>

						<DialogFormField
							id="tenantNotes"
							label={t("form.notes")}
							optionalLabel={t("form.optional")}
						>
							<Textarea
								id="tenantNotes"
								value={notes}
								onChange={(event) => setNotes(event.target.value)}
								disabled={isSubmitting}
								className="text-base min-h-20 resize-none"
								rows={3}
							/>
						</DialogFormField>

						<DialogActions
							primaryLabel={mode === "edit" ? t("saveButton") : t("addButton")}
							pendingLabel={
								mode === "edit" ? sharedT("saving") : sharedT("adding")
							}
							cancelLabel={t("form.cancel")}
							isSubmitting={isSubmitting}
							primaryDisabled={!canSubmit}
							onCancel={() => handleOpenChange(false)}
						/>
					</form>
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorKind !== null}
				onOpenChange={(nextOpen) => !nextOpen && setErrorKind(null)}
				title={
					errorKind === "roomOccupied"
						? t("errors.roomOccupied.title")
						: errorKind === "update"
							? t("errors.update.title")
							: t("errors.create.title")
				}
				description={
					errorKind === "roomOccupied"
						? t("errors.roomOccupied.description")
						: errorKind === "update"
							? t("errors.update.description")
							: t("errors.create.description")
				}
			/>
		</>
	);
}
