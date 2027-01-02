"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { FaqAccordion } from "@/components/marketing/islands/faq-accordion";
import { TrackedLink } from "@/components/shared/tracked-link";
import { Button } from "@/components/ui/button";
import {
	FREE_ROOM_LIMIT,
	PREPAID_PLAN_IDS,
	PREPAID_PLANS,
	YEARLY_SAVINGS_VND,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { usePrepaidFormat } from "./prepaid-format";

const freeFeatures = ["rooms", "tenants", "charges"] as const;
const faqQuestions = ["transfer", "activation", "renewal", "expiry"] as const;

export function PrepaidPricing() {
	const t = useTranslations("prepaidBilling");
	const { money } = usePrepaidFormat();
	const priceClass = "text-2xl font-semibold tracking-tight tabular-nums";
	return (
		<div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
			{(["free", "plus"] as const).map((tier) => {
				const free = tier === "free";
				const features = free
					? freeFeatures.map((feature) => t(`freeFeatures.${feature}`))
					: [t("everythingFree"), t("futureAccess")];
				return (
					<article
						key={tier}
						className={cn(
							"grid gap-5 rounded-2xl border p-5 md:row-span-3 md:grid-rows-subgrid lg:p-7",
							free ? "border-border bg-card" : "border-primary/40 bg-primary/5",
						)}
					>
						<div>
							<h3 className="text-center text-2xl font-bold tracking-tight">
								{t(tier)}
							</h3>
							<p className="mt-1 text-center text-sm text-pretty text-muted-foreground">
								{free
									? t("roomCap", { limit: FREE_ROOM_LIMIT })
									: t("unlimited")}
							</p>
							<ul className="mt-5 space-y-2.5 text-sm text-secondary-foreground">
								{features.map((feature) => (
									<li key={feature} className="flex gap-2.5">
										<Check
											className="mt-0.5 size-4 shrink-0 text-primary"
											aria-hidden="true"
										/>
										{feature}
									</li>
								))}
							</ul>
						</div>
						<div className="@container border-t border-border pt-5">
							{free ? (
								<div className="flex h-full flex-col gap-4">
									<div className="grow text-center">
										<p className={priceClass}>{money(0)}</p>
										<p className="mt-1 text-sm text-muted-foreground">
											{t("freePeriod")}
										</p>
									</div>
									<Button asChild variant="outline" className="w-full">
										<TrackedLink
											href="/dashboard"
											event="cta_clicked"
											eventData={{ location: "pricing_free" }}
										>
											{t("startFree")}
										</TrackedLink>
									</Button>
								</div>
							) : (
								<div className="grid gap-5 @xs:grid-cols-2 @xs:gap-4">
									{PREPAID_PLAN_IDS.map((plan) => {
										const { amountVnd, months } = PREPAID_PLANS[plan];
										const yearly = plan === "yearly";
										return (
											<div key={plan} className="flex flex-col gap-3">
												<div className="grow text-center">
													<p className={priceClass}>{money(amountVnd)}</p>
													<p className="mt-1 text-sm text-muted-foreground">
														{t("monthlyRate", {
															amount: money(amountVnd / months),
														})}
													</p>
													{yearly && (
														<p className="mx-auto mt-2 w-fit rounded-full bg-primary-strong/10 px-2 py-0.5 text-xs font-semibold text-primary-strong">
															{t("yearSavings", {
																amount: money(YEARLY_SAVINGS_VND),
															})}
														</p>
													)}
												</div>
												<Button
													asChild
													variant={yearly ? "default" : "outline"}
													className={cn(
														"h-auto min-h-11 w-full whitespace-normal px-3",
														yearly
															? "bg-primary-strong hover:bg-primary-strong/90"
															: "border-primary/40",
													)}
												>
													<TrackedLink
														href="/dashboard/settings"
														event="cta_clicked"
														eventData={{ location: `pricing_${plan}` }}
													>
														{t(`choose.${plan}`)}
													</TrackedLink>
												</Button>
											</div>
										);
									})}
								</div>
							)}
						</div>
						<p className="text-center text-xs text-pretty text-muted-foreground">
							{free ? t("freeTry") : t("noAuto")}
						</p>
					</article>
				);
			})}
		</div>
	);
}

export function PrepaidFaq() {
	const t = useTranslations("prepaidBilling");
	const items = faqQuestions.map((question) => ({
		question: t(`faq.${question}.question`),
		answer: t(`faq.${question}.answer`),
	}));

	return <FaqAccordion items={items} />;
}
