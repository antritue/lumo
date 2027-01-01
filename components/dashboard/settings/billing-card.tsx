"use client";

import {
	CalendarDays,
	House,
	Lock,
	ReceiptText,
	TriangleAlert,
} from "lucide-react";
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

function BillingCardSkeleton() {
	return (
		<div className="space-y-5" aria-hidden="true">
			<div className="rounded-xl border border-border bg-secondary/50 p-4 sm:p-5">
				<div className="flex items-start justify-between gap-4">
					<div className="space-y-2">
						<Skeleton className="h-4 w-24" />
						<Skeleton className="h-7 w-20" />
					</div>
					<Skeleton className="size-10 rounded-full" />
				</div>
				<div className="mt-4 space-y-3 border-t border-border pt-4">
					<Skeleton className="h-4 w-36" />
					<Skeleton className="h-2 w-full rounded-full" />
				</div>
			</div>
			<Skeleton className="h-11 w-28 rounded-full" />
		</div>
	);
}

export function SettingsBillingCard() {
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
	const paidThrough = status?.paidThrough ?? null;
	const usageLabel = billingT("usage", {
		count: roomCount,
		limit: roomLimit,
	});
	const overLimit = !isPaid && roomLimit > 0 && roomCount > roomLimit;
	const usagePercent =
		roomLimit > 0
			? Math.min(100, Math.round((roomCount / roomLimit) * 100))
			: 0;

	const planLabel = isPaid ? billingT("plus") : billingT("free");
	const actionLabel = pendingOrder
		? billingT("plan.resume")
		: billingT(isPaid ? "plan.renew" : "plan.upgrade");
	const primaryActionLabel = user ? actionLabel : billingT("settings.signIn");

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
					<CardTitle>{billingT("settings.title")}</CardTitle>
					<CardDescription>{billingT("settings.description")}</CardDescription>
				</CardHeader>
				<CardContent>
					{authLoading || billingStatus === "loading" ? (
						<BillingCardSkeleton />
					) : billingStatus === "failed" ? (
						<ErrorState onRetry={() => fetchStatus()} />
					) : (
						<div className="space-y-5">
							<div className="rounded-xl border border-border bg-secondary/50 p-4 sm:p-5">
								<div className="flex items-start justify-between gap-4">
									<div className="min-w-0 space-y-1">
										<p className="text-sm text-muted-foreground">
											{billingT("currentPlan")}
										</p>
										<p className="text-2xl font-semibold tracking-tight text-foreground">
											{planLabel}
										</p>
									</div>
									{!user && (
										<span
											className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
											aria-hidden="true"
										>
											<Lock className="size-5" />
										</span>
									)}
								</div>

								<div className="mt-4 border-t border-border pt-4">
									{!user ? (
										<p className="text-sm leading-relaxed text-muted-foreground">
											{billingT("settings.signedOutPrompt")}
										</p>
									) : isPaid ? (
										<div className="space-y-2">
											{paidThrough && (
												<p className="flex items-center gap-2 text-sm text-muted-foreground">
													<CalendarDays
														className="size-4 shrink-0"
														aria-hidden="true"
													/>
													<span>
														{billingT("paidThrough")}:{" "}
														<time
															dateTime={paidThrough}
															className="font-medium text-foreground"
														>
															{date(paidThrough)}
														</time>
													</span>
												</p>
											)}
											<p className="flex items-center gap-2 text-sm text-muted-foreground">
												<House className="size-4 shrink-0" aria-hidden="true" />
												{billingT("usageUnlimited", { count: roomCount })}
											</p>
										</div>
									) : (
										<div className="space-y-3">
											<div>
												<p className="text-sm font-medium text-foreground">
													{usageLabel}
												</p>
												{roomLimit > 0 && (
													<div
														className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
														role="progressbar"
														aria-valuemin={0}
														aria-valuemax={roomLimit}
														aria-valuenow={roomCount}
														aria-label={usageLabel}
													>
														<div
															className={cn(
																"h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
																overLimit ? "bg-destructive" : "bg-primary",
															)}
															style={{ width: `${usagePercent}%` }}
														/>
													</div>
												)}
											</div>

											{overLimit && (
												<p className="flex items-start gap-2.5 rounded-xl border border-accent/50 bg-accent/10 px-3 py-2.5 text-sm leading-relaxed text-accent-foreground">
													<TriangleAlert
														className="mt-0.5 size-4 shrink-0"
														aria-hidden="true"
													/>
													<span>{billingT("overLimit")}</span>
												</p>
											)}
										</div>
									)}
								</div>
							</div>

							{user && pendingOrder && (
								<p className="flex items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-secondary-foreground">
									<ReceiptText
										className="mt-0.5 size-4 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
									<span>
										{billingT("openOrder", {
											amount: money(pendingOrder.amountVnd),
										})}
									</span>
								</p>
							)}

							<Button
								type="button"
								className="w-fit"
								aria-haspopup={user ? "dialog" : undefined}
								onClick={user ? () => setUpgradeOpen(true) : handleSignIn}
							>
								{primaryActionLabel}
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
