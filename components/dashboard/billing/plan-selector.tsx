"use client";

import { Check, Info, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
	PREPAID_PLAN_IDS,
	PREPAID_PLANS,
	type PrepaidPlan,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { CheckoutPhase } from "./prepaid-checkout-view";
import { usePrepaidFormat } from "./prepaid-format";

interface PlanSelectorProps {
	phase: CheckoutPhase;
	onChoose: (plan: PrepaidPlan) => void;
}

export function PlanSelector({ phase, onChoose }: PlanSelectorProps) {
	const billingT = useTranslations("prepaidBilling");
	const checkoutT = useTranslations("prepaidBilling.checkout");
	const { money } = usePrepaidFormat();

	const busy =
		phase.type === "preparing" ||
		phase.type === "updating" ||
		phase.type === "cancelling";
	const selectedPlan = phase.type === "empty" ? null : phase.plan;
	const loadingPlan =
		phase.type === "preparing" || phase.type === "updating" ? phase.plan : null;
	const currentOrderPlan = "order" in phase ? phase.order.plan : null;
	const showHelp = "order" in phase;

	return (
		<fieldset className="min-w-0" disabled={busy}>
			<legend className="mb-2.5 text-sm font-medium text-foreground">
				{checkoutT("chooseTerm")}
			</legend>
			<div className="grid gap-2.5 sm:grid-cols-2">
				{PREPAID_PLAN_IDS.map((plan) => {
					const term = PREPAID_PLANS[plan];
					const selected = selectedPlan === plan;
					const isUpdating = loadingPlan === plan;
					const isCurrentOrderPlan = currentOrderPlan === plan;
					return (
						<button
							key={plan}
							type="button"
							aria-pressed={selected}
							aria-busy={isUpdating || undefined}
							disabled={busy || isCurrentOrderPlan}
							onClick={() => onChoose(plan)}
							className={cn(
								"flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-[background-color,border-color,box-shadow,opacity] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-default motion-reduce:transition-none",
								selected
									? "border-primary bg-primary/10 shadow-soft ring-1 ring-primary/20"
									: "border-border bg-card enabled:hover:border-primary/30 enabled:hover:bg-secondary enabled:active:bg-muted",
								busy && !selected && "opacity-60",
								busy && selected && "opacity-80",
							)}
						>
							<span className="flex min-w-0 flex-col gap-0.5">
								<span className="text-sm font-semibold text-foreground">
									{billingT(`term.${plan}`)}
								</span>
								<span className="text-sm font-medium tabular-nums text-muted-foreground">
									{money(term.amountVnd)}
								</span>
							</span>
							<span
								aria-hidden="true"
								className={cn(
									"grid size-6 shrink-0 place-items-center rounded-full border transition-colors duration-150 motion-reduce:transition-none",
									selected
										? "border-primary bg-primary text-primary-foreground"
										: "border-border bg-card text-transparent",
								)}
							>
								{isUpdating ? (
									<Loader2 className="size-3.5 animate-spin" />
								) : selected ? (
									<Check className="size-3.5" strokeWidth={2.5} />
								) : null}
							</span>
						</button>
					);
				})}
			</div>
			{showHelp && (
				<p className="mt-2.5 flex items-start gap-1.5 text-xs text-secondary-foreground">
					<Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
					<span>{checkoutT("memoHelp")}</span>
				</p>
			)}
		</fieldset>
	);
}
