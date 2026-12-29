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
import type { Property } from "./types";

interface UpsertPropertyDialogProps {
	mode: "add" | "edit";
	property?: Property;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (id: string | null, name: string) => Promise<void>;
}

export function UpsertPropertyDialog({
	mode,
	property,
	open,
	onOpenChange,
	onSave,
}: UpsertPropertyDialogProps) {
	const t = useTranslations("app.properties");
	const sharedT = useTranslations("app.shared.dialog");
	const [propertyName, setPropertyName] = useState("");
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
		}
		if (mode === "edit" && property) {
			setPropertyName(property.name);
		} else {
			setPropertyName("");
		}
	}, [mode, property, open]);

	const handleSubmit = async (e: SubmitEvent) => {
		e.preventDefault();
		const trimmedName = propertyName.trim();
		if (!trimmedName) return;

		await execute(
			async () => {
				const id = mode === "edit" && property ? property.id : null;
				await onSave(id, trimmedName);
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

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent aria-busy={isSubmitting || undefined}>
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
					</DialogHeader>

					<form onSubmit={handleSubmit} className="space-y-4">
						<DialogFormField id="propertyName" label={t("name")}>
							<Input
								id="propertyName"
								type="text"
								value={propertyName}
								onChange={(e) => setPropertyName(e.target.value)}
								placeholder={t("inputPlaceholder")}
								disabled={isSubmitting}
								className="text-base h-12"
							/>
						</DialogFormField>

						<DialogActions
							primaryLabel={mode === "edit" ? t("saveButton") : t("addButton")}
							pendingLabel={
								mode === "edit" ? sharedT("saving") : sharedT("adding")
							}
							cancelLabel={t("cancel")}
							isSubmitting={isSubmitting}
							primaryDisabled={!propertyName.trim()}
							onCancel={() => handleOpenChange(false)}
						/>
					</form>
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorOpen}
				onOpenChange={setErrorOpen}
				title={
					mode === "add" ? t("errors.create.title") : t("errors.update.title")
				}
				description={errorMessage}
			/>
		</>
	);
}
