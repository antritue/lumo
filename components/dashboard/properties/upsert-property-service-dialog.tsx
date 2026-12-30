"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { type SubmitEvent, useEffect, useState } from "react";
import { AmountInput } from "@/components/shared/amount-input";
import { DialogActions } from "@/components/shared/dialog-actions";
import { DialogFormField } from "@/components/shared/dialog-form-field";
import { DialogFormGroup } from "@/components/shared/dialog-form-group";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { useDialogSubmission } from "@/components/shared/use-dialog-submission";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { CURRENCY_CODE } from "@/lib/constants";
import { DuplicatePropertyServiceError } from "./property-services-store";

type ErrorType = "create" | "update" | "duplicate" | null;

interface UpsertPropertyServiceDialogProps {
	mode: "add" | "edit";
	service?: {
		id: string;
		serviceName: string;
		unitLabel: string | null;
		pricingType: "flat" | "variable";
		flatAmount: number | null;
		unitPrice: number | null;
		isMetered?: boolean | null;
	};
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (
		id: string | null,
		serviceName: string,
		unitLabel: string | null,
		pricingType: "flat" | "variable",
		flatAmount: number | null,
		unitPrice: number | null,
		isMetered: boolean,
	) => Promise<void>;
}

export function UpsertPropertyServiceDialog({
	mode,
	service,
	open,
	onOpenChange,
	onSave,
}: UpsertPropertyServiceDialogProps) {
	const t = useTranslations("app.propertyServices");
	const tf = useTranslations("app.serviceForm");
	const sharedT = useTranslations("app.shared.dialog");
	const [serviceName, setServiceName] = useState("");
	const [unitLabel, setUnitLabel] = useState("");
	const [pricingType, setPricingType] = useState<"flat" | "variable">("flat");
	const [amount, setAmount] = useState("");
	const [isMetered, setIsMetered] = useState(false);

	const [errorType, setErrorType] = useState<ErrorType>(null);
	const { isSubmitting, execute, handleOpenChange } = useDialogSubmission(
		open,
		onOpenChange,
	);

	useEffect(() => {
		if (open) {
			setErrorType(null);
		}
		if (service) {
			setServiceName(service.serviceName);
			setUnitLabel(service.unitLabel ?? "");
			setPricingType(service.pricingType);
			setAmount(
				service.pricingType === "flat"
					? (service.flatAmount?.toString() ?? "")
					: (service.unitPrice?.toString() ?? ""),
			);
			setIsMetered(service.isMetered ?? false);
		} else {
			setServiceName("");
			setUnitLabel("");
			setPricingType("flat");
			setAmount("");
			setIsMetered(false);
		}
	}, [service, open]);

	const handleSubmit = async (e: SubmitEvent) => {
		e.preventDefault();
		const trimmedServiceName = serviceName.trim();
		if (!trimmedServiceName) return;

		await execute(
			async () => {
				const parsedAmount = amount ? Number.parseFloat(amount) : null;
				const id = mode === "edit" && service ? service.id : null;
				await onSave(
					id,
					trimmedServiceName,
					unitLabel || null,
					pricingType,
					pricingType === "flat" ? parsedAmount : null,
					pricingType === "variable" ? parsedAmount : null,
					isMetered,
				);
			},
			{
				onError: (error) => {
					setErrorType(
						error instanceof DuplicatePropertyServiceError
							? "duplicate"
							: mode === "add"
								? "create"
								: "update",
					);
				},
			},
		);
	};

	const title = mode === "edit" ? t("editTitle") : t("addButton");
	const errorKey = errorType ?? "create";

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent aria-busy={isSubmitting || undefined}>
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
					</DialogHeader>

					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="space-y-4">
							<DialogFormField id="serviceName" label={t("name")}>
								<Input
									id="serviceName"
									type="text"
									value={serviceName}
									onChange={(e) => setServiceName(e.target.value)}
									disabled={isSubmitting}
									className="text-base h-12"
								/>
							</DialogFormField>

							<DialogFormGroup
								legendId="pricingType-legend"
								label={t("pricingType")}
								role="radiogroup"
								contentClassName="flex gap-4 mt-2"
							>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="radio"
										name="pricingType"
										value="flat"
										checked={pricingType === "flat"}
										onChange={() => {
											setPricingType("flat");
											setAmount("");
											setIsMetered(false);
										}}
										disabled={isSubmitting}
										className="h-4 w-4"
									/>
									<span className="text-sm">{t("flat")}</span>
								</label>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="radio"
										name="pricingType"
										value="variable"
										checked={pricingType === "variable"}
										onChange={() => {
											setPricingType("variable");
											setAmount("");
										}}
										disabled={isSubmitting}
										className="h-4 w-4"
									/>
									<span className="text-sm">{t("variable")}</span>
								</label>
							</DialogFormGroup>

							<DialogFormField
								id="amount"
								label={
									pricingType === "flat" ? tf("flatAmount") : tf("unitPrice")
								}
							>
								<div className="relative">
									<AmountInput
										id="amount"
										value={amount}
										onChange={setAmount}
										disabled={isSubmitting}
										placeholder={
											pricingType === "flat"
												? t("flatAmountPlaceholder")
												: t("unitPricePlaceholder")
										}
										className="text-base h-12 pr-16"
									/>
									<span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
										{CURRENCY_CODE}
									</span>
								</div>
							</DialogFormField>

							{pricingType === "variable" && (
								<>
									<DialogFormField
										id="unitLabel"
										label={t("unitLabel")}
										optionalLabel={t("optional")}
									>
										<Input
											id="unitLabel"
											type="text"
											value={unitLabel}
											onChange={(e) => setUnitLabel(e.target.value)}
											disabled={isSubmitting}
											className="text-base h-12"
										/>
									</DialogFormField>
									<div className="flex items-center gap-2">
										<label className="flex items-center gap-2 cursor-pointer">
											<input
												type="checkbox"
												checked={isMetered}
												onChange={(e) => setIsMetered(e.target.checked)}
												disabled={isSubmitting}
												className="h-4 w-4"
											/>
											<span className="text-sm">{t("metered")}</span>
										</label>
										<Popover>
											<PopoverTrigger asChild>
												<button
													type="button"
													disabled={isSubmitting}
													className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
													aria-label={t("meteredInfoLabel")}
												>
													<Info className="h-3.5 w-3.5" />
												</button>
											</PopoverTrigger>
											<PopoverContent
												side="top"
												align="start"
												className="max-w-80 text-xs leading-relaxed"
											>
												<p>{t("meteredTooltip")}</p>
											</PopoverContent>
										</Popover>
									</div>
								</>
							)}
						</div>

						<p className="text-xs text-muted-foreground leading-relaxed">
							{mode === "add" ? t("addNotice") : t("editNotice")}
						</p>

						<DialogActions
							primaryLabel={mode === "edit" ? tf("saveButton") : t("addButton")}
							pendingLabel={
								mode === "edit" ? sharedT("saving") : sharedT("adding")
							}
							cancelLabel={tf("cancel")}
							isSubmitting={isSubmitting}
							primaryDisabled={!serviceName.trim()}
							onCancel={() => handleOpenChange(false)}
						/>
					</form>
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorType !== null}
				onOpenChange={(nextOpen) => !nextOpen && setErrorType(null)}
				title={t(`errors.${errorKey}.title`)}
				description={t(`errors.${errorKey}.description`)}
			/>
		</>
	);
}
