"use client";

import { Lock, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/dashboard/auth";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { PrepaidBillingDialog } from "@/components/dashboard/billing/prepaid-billing-dialog";
import { usePrepaidFormat } from "@/components/dashboard/billing/prepaid-format";
import { useBillingStore } from "@/components/dashboard/billing/store";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FREE_ROOM_LIMIT } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function SettingsBillingCard() {
	const t = useTranslations("app");
	const authT = useTranslations("auth");
	const billingT = useTranslations("prepaidBilling");
	const status = useBillingStore((s) => s.status);
	const pendingOrder = useBillingStore((s) => s.pendingOrder);
	const billingStatus = useBillingStore((s) => s.billingStatus);
	const fetchStatus = useBillingStore((s) => s.fetchStatus);
	const refreshStatus = useBillingStore((s) => s.refreshStatus);
	const user = useAuthStore((s) => s.user);
	const authLoading = useAuthStore((s) => s.loading);
	const { signInWithGoogle } = useAuth();
	const { date, money } = usePrepaidFormat();

	const [upgradeOpen, setUpgradeOpen] = useState(false);
	const [signInErrorOpen, setSignInErrorOpen] = useState(false);

	useEffect(() => {
		if (user) {
			fetchStatus();
		}
	}, [user, fetchStatus]);

	const isPaid = status?.isPaid ?? false;
	const roomCount = status?.roomCount ?? 0;
	const roomLimit = status?.roomLimit ?? FREE_ROOM_LIMIT;

	const planLabel = isPaid ? billingT("plus") : billingT("free");
	const actionLabel = pendingOrder
		? billingT("plan.resume")
		: billingT(isPaid ? "plan.renew" : "plan.upgrade");

	const handleSignIn = async () => {
		try {
			await signInWithGoogle();
		} catch {
			setSignInErrorOpen(true);
		}
	};

	return (
		<section>
			<Card>
				<CardHeader>
					<CardTitle>{t("settingsBilling.title")}</CardTitle>
					<CardDescription>
						{t("settingsBilling.planDescription")}
					</CardDescription>
				</CardHeader>
				<CardContent>
					{authLoading || billingStatus === "loading" ? (
						<div className="space-y-3">
							<Skeleton className="h-5 w-28" />
							<Skeleton className="h-4 w-44" />
						</div>
					) : billingStatus === "failed" ? (
						<ErrorState onRetry={() => fetchStatus()} />
					) : !user ? (
						<div className="space-y-5">
							<div className="rounded-xl border border-border bg-secondary/50 p-4">
								<div className="flex items-center justify-between gap-4">
									<div className="space-y-1">
										<p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
											{t("settingsBilling.currentPlan")}
										</p>
										<p className="text-xl font-semibold text-foreground">
											{t("settingsBilling.planFree")}
										</p>
									</div>
									<div
										className="flex h-9 w-9 items-center justify-center rounded-full bg-muted"
										aria-hidden="true"
									>
										<Lock className="h-4 w-4 text-muted-foreground" />
									</div>
								</div>
								<p className="mt-3 text-sm text-muted-foreground leading-relaxed">
									{t("settingsBilling.signedOutPrompt")}
								</p>
							</div>

							<Button
								type="button"
								className="w-fit"
								onClick={handleSignIn}
								disabled={authLoading}
							>
								{t("settingsBilling.signIn")}
							</Button>
						</div>
					) : (
						<div className="space-y-5">
							<div className="rounded-xl border border-border bg-secondary/50 p-4">
								<div className="space-y-1">
									<p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
										{t("settingsBilling.currentPlan")}
									</p>
									<p className="text-xl font-semibold text-foreground">
										{planLabel}
									</p>
								</div>

								{isPaid && status?.paidThrough && (
									<p className="mt-2 text-sm text-muted-foreground">
										{billingT("paidThrough")}: {date(status.paidThrough)}
									</p>
								)}

								{!isPaid && roomLimit > 0 && (
									<div
										className="mt-4 mb-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
										role="progressbar"
										aria-valuemin={0}
										aria-valuemax={roomLimit}
										aria-valuenow={roomCount}
										aria-label={billingT("usage", {
											count: roomCount,
											limit: roomLimit,
										})}
									>
										<div
											className={cn(
												"h-full rounded-full transition-[width] duration-300",
												roomCount > roomLimit ? "bg-destructive" : "bg-primary",
											)}
											style={{
												width: `${Math.min(
													100,
													Math.round((roomCount / roomLimit) * 100),
												)}%`,
											}}
										/>
									</div>
								)}

								<p
									className={cn(
										"text-sm text-muted-foreground",
										isPaid && "mt-3",
									)}
								>
									{isPaid
										? billingT("usageUnlimited", { count: roomCount })
										: billingT("usage", {
												count: roomCount,
												limit: roomLimit,
											})}
								</p>

								{!isPaid && roomCount > roomLimit && (
									<p className="mt-3 flex items-start gap-2 rounded-xl border border-accent/50 bg-accent/10 px-3 py-2.5 text-sm text-accent-foreground">
										<TriangleAlert
											className="mt-0.5 size-4 shrink-0"
											aria-hidden="true"
										/>
										{billingT("overLimit")}
									</p>
								)}
							</div>

							{pendingOrder && (
								<p className="rounded-xl bg-secondary px-3 py-2.5 text-sm text-secondary-foreground">
									{billingT("openOrder", {
										amount: money(pendingOrder.amountVnd),
									})}
								</p>
							)}

							<Button
								type="button"
								className="w-fit"
								onClick={() => setUpgradeOpen(true)}
							>
								{actionLabel}
							</Button>
						</div>
					)}
				</CardContent>
			</Card>

			<PrepaidBillingDialog
				open={upgradeOpen}
				onOpenChange={(open) => {
					setUpgradeOpen(open);
					if (!open) {
						void refreshStatus();
					}
				}}
			/>

			<ErrorDialog
				open={signInErrorOpen}
				onOpenChange={setSignInErrorOpen}
				title={authT("error.title")}
				description={authT("error.description")}
			/>
		</section>
	);
}
