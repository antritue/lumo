"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useAuth, useAuthActions } from "@/components/dashboard/auth";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
	getTourProgress,
	getTourStep,
	hasTourRoomPaymentThisMonth,
	isLastTourStep,
	type TourStepKey,
	useTourActive,
	useTourStore,
} from "./store";
import { useTourCardHeight } from "./tour-layout";

function getStepBodyKey(stepKey: TourStepKey, hasPayment: boolean) {
	if (stepKey === "done" && !hasPayment) {
		return "steps.done.bodyWithoutPayment";
	}
	return `steps.${stepKey}.body`;
}

export function TourCard() {
	const t = useTranslations("app.tour");
	const router = useRouter();
	const pathname = usePathname();
	const { user, loading } = useAuth();
	const { signIn, errorDialog } = useAuthActions();

	const active = useTourActive();
	const stepIndex = useTourStore((state) => state.stepIndex);
	const next = useTourStore((state) => state.next);
	const previous = useTourStore((state) => state.previous);
	const skip = useTourStore((state) => state.skip);
	const hasTourPayment = useRentPaymentsStore((state) =>
		hasTourRoomPaymentThisMonth(state.rentPayments),
	);
	const step = getTourStep(stepIndex);
	const visible = active && !loading && !user;

	const cardRef = useRef<HTMLElement>(null);
	useTourCardHeight(cardRef, visible);

	useEffect(() => {
		if (!active) return;
		if (pathname !== step.path) {
			router.push(step.path);
		}
	}, [active, pathname, router, step.path]);

	if (!visible) return null;

	const progress = getTourProgress(stepIndex);
	const isLastStep = isLastTourStep(stepIndex);
	const totalStepsInSection = progress.stepKeys.length;

	return (
		<>
			<section
				ref={cardRef}
				aria-label={t("sectionProgress", {
					currentSection: progress.currentSection,
					totalSections: progress.totalSections,
					currentStep: progress.currentStep,
					totalStepsInSection,
				})}
				data-tour-card
				data-radix-aria-hidden-exclude
				style={{ pointerEvents: "auto" }}
				className="pointer-events-auto fixed inset-x-4 bottom-20 z-[60] mx-auto max-w-md rounded-2xl border border-border bg-card p-4 shadow-soft-lg sm:p-5 md:bottom-6"
			>
				<div className="flex items-start justify-between gap-4">
					<div className="flex items-center gap-2">
						<span className="text-xs font-medium uppercase tracking-wide text-primary">
							{t("sectionOf", {
								currentSection: progress.currentSection,
								totalSections: progress.totalSections,
							})}
						</span>
						{totalStepsInSection > 1 && (
							<span className="flex items-center gap-1" aria-hidden="true">
								{progress.stepKeys.map((stepKey, index) => (
									<span
										key={stepKey}
										className={cn(
											"h-1.5 w-1.5 rounded-full",
											index < progress.currentStep
												? "bg-primary"
												: "bg-muted-foreground/30",
										)}
									/>
								))}
							</span>
						)}
					</div>
					<Button variant="ghost" size="sm" onClick={skip}>
						{t("skip")}
					</Button>
				</div>
				<h2 className="mt-1 text-base font-semibold text-foreground">
					{t(`steps.${step.key}.title`)}
				</h2>
				<p className="mt-1 text-sm leading-relaxed text-muted-foreground">
					{t(getStepBodyKey(step.key, hasTourPayment))}
				</p>
				<div className="mt-4 flex items-center justify-end gap-2">
					{stepIndex > 0 && (
						<Button variant="outline" size="sm" onClick={previous}>
							{t("back")}
						</Button>
					)}
					<Button size="sm" onClick={isLastStep ? signIn : next}>
						{isLastStep ? t("signIn") : t("next")}
					</Button>
				</div>
			</section>
			<ErrorDialog {...errorDialog} />
		</>
	);
}
