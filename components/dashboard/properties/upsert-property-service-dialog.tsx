"use client";

import { Info, Loader2 } from "lucide-react";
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
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { CURRENCY_CODE } from "@/lib/constants";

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
	const [serviceName, setServiceName] = useState("");
	const [unitLabel, setUnitLabel] = useState("");
	const [pricingType, setPricingType] = useState<"flat" | "variable">("flat");
	const [amount, setAmount] = useState("");
	const [isMetered, setIsMetered] = useState(false);

	const [errorOpen, setErrorOpen] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		if (open) {
			setIsSubmitting(false);
			setErrorOpen(false);
			setErrorMessage("");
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

		setIsSubmitting(true);

		try {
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
							data-testid="service-save-loader"
						/>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="space-y-4">
							<div className="space-y-2">
								<label htmlFor="serviceName" className="text-sm font-medium">
									{t("name")}
								</label>
								<Input
									id="serviceName"
									type="text"
									value={serviceName}
									onChange={(e) => setServiceName(e.target.value)}
									className="text-base h-12 mt-2"
									autoFocus
								/>
							</div>

							<fieldset className="space-y-2">
								<legend id="pricingType-legend" className="text-sm font-medium">
									{t("pricingType")}
								</legend>
								<div
									className="flex gap-4 mt-2"
									role="radiogroup"
									aria-labelledby="pricingType-legend"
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
											className="h-4 w-4"
										/>
										<span className="text-sm">{t("variable")}</span>
									</label>
								</div>
							</fieldset>

							<div className="space-y-2">
								<label htmlFor="amount" className="text-sm font-medium">
									{pricingType === "flat" ? tf("flatAmount") : tf("unitPrice")}
								</label>
								<div className="relative">
									<AmountInput
										id="amount"
										value={amount}
										onChange={setAmount}
										placeholder={
											pricingType === "flat"
												? t("flatAmountPlaceholder")
												: t("unitPricePlaceholder")
										}
										className="text-base h-12 pr-16 mt-2"
									/>
									<span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
										{CURRENCY_CODE}
									</span>
								</div>
							</div>

							{pricingType === "variable" && (
								<>
									<div className="space-y-2">
										<label htmlFor="unitLabel" className="text-sm font-medium">
											{t("unitLabel")}
											<span className="text-muted-foreground font-normal ml-1">
												({t("optional")})
											</span>
										</label>
										<Input
											id="unitLabel"
											type="text"
											value={unitLabel}
											onChange={(e) => setUnitLabel(e.target.value)}
											className="text-base h-12 mt-2"
										/>
									</div>
									<div className="flex items-center gap-2">
										<label className="flex items-center gap-2 cursor-pointer">
											<input
												type="checkbox"
												checked={isMetered}
												onChange={(e) => setIsMetered(e.target.checked)}
												className="h-4 w-4"
											/>
											<span className="text-sm">{t("metered")}</span>
										</label>
										<Popover>
											<PopoverTrigger asChild>
												<button
													type="button"
													className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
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

						<div className="flex gap-3">
							<Button
								type="submit"
								size="lg"
								className="flex-1"
								disabled={!serviceName.trim()}
							>
								{mode === "edit" ? tf("saveButton") : t("addButton")}
							</Button>
							<Button
								type="button"
								variant="outline"
								size="lg"
								className="flex-1"
								onClick={() => onOpenChange(false)}
							>
								{tf("cancel")}
							</Button>
						</div>
					</form>
				)}

				<ErrorDialog
					open={errorOpen}
					onOpenChange={setErrorOpen}
					title={
						mode === "add" ? t("errors.create.title") : t("errors.update.title")
					}
					description={errorMessage}
				/>
			</DialogContent>
		</Dialog>
	);
}
