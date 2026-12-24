"use client";

import { Check, Copy, Loader2, QrCode } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { CheckoutPhase } from "./prepaid-checkout-view";
import { usePrepaidFormat } from "./prepaid-format";

function useCopyFeedback(text: string) {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) return;
		const timer = window.setTimeout(() => setCopied(false), 2000);
		return () => window.clearTimeout(timer);
	}, [copied]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};

	return { copied, copy };
}

function DetailRow({
	label,
	value,
	emphasized = false,
	children,
}: {
	label: ReactNode;
	value: ReactNode;
	emphasized?: boolean;
	children?: ReactNode;
}) {
	return (
		<div className="flex items-start justify-between gap-3 py-3">
			<div className="min-w-0">
				<dt className="text-xs text-muted-foreground">{label}</dt>
				<dd
					className={cn(
						"mt-1 break-words text-sm font-medium",
						emphasized && "text-base tabular-nums",
					)}
				>
					{value}
				</dd>
			</div>
			{children}
		</div>
	);
}

function CopyableDetailRow({
	label,
	value,
	copyText = value,
	emphasized = false,
	disabled = false,
}: {
	label: string;
	value: string;
	copyText?: string;
	emphasized?: boolean;
	disabled?: boolean;
}) {
	const checkoutT = useTranslations("prepaidBilling.checkout");
	const { copied, copy } = useCopyFeedback(copyText);

	return (
		<DetailRow label={label} value={value} emphasized={emphasized}>
			<div className="flex h-9 shrink-0 items-center">
				{!copied && (
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-9 w-9"
						aria-label={checkoutT("copy", { field: label })}
						disabled={disabled}
						onClick={copy}
					>
						<Copy aria-hidden="true" />
					</Button>
				)}
				<span
					role="status"
					className={
						copied
							? "flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-muted-foreground"
							: "sr-only"
					}
				>
					{copied && (
						<>
							<Check className="size-4 text-primary" aria-hidden="true" />
							{checkoutT("copied")}
						</>
					)}
				</span>
			</div>
		</DetailRow>
	);
}

function DetailsSkeleton() {
	return (
		<div
			className="min-w-0 divide-y divide-border border-y border-border"
			aria-hidden="true"
		>
			{[0, 1, 2, 3, 4].map((row) => (
				<div key={row} className="flex items-start justify-between gap-3 py-3">
					<div className="space-y-1.5">
						<Skeleton className="h-3 w-16" />
						<Skeleton className="h-4 w-24" />
					</div>
					<Skeleton className="size-7 rounded-md" />
				</div>
			))}
		</div>
	);
}

interface TransferPanelProps {
	phase: CheckoutPhase;
}

export function TransferPanel({ phase }: TransferPanelProps) {
	const checkoutT = useTranslations("prepaidBilling.checkout");
	const { money } = usePrepaidFormat();

	if (phase.type === "empty") {
		return (
			<div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-secondary/30 p-4">
				<span
					className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground"
					aria-hidden="true"
				>
					<QrCode className="size-5" />
				</span>
				<p className="min-w-0 text-sm text-secondary-foreground">
					{checkoutT("choosePlanPrompt")}
				</p>
			</div>
		);
	}

	const order = "order" in phase ? phase.order : null;
	const updating = phase.type === "updating";
	const loading = phase.type === "preparing" || updating;

	return (
		<div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
			<div className="mx-auto flex w-fit flex-col items-center gap-2">
				<div
					className={cn(
						"relative flex size-52 items-center justify-center overflow-hidden rounded-xl border bg-white transition-colors duration-200 motion-reduce:transition-none",
						updating ? "border-primary/30" : "border-border",
					)}
					aria-busy={loading}
				>
					{order ? (
						<>
							{/* biome-ignore lint/performance/noImgElement: SePay's VietQR image is served as-is */}
							<img
								key={order.qrUrl}
								src={order.qrUrl}
								alt={checkoutT("qrAlt")}
								className={cn(
									"size-full animate-qr-refresh object-contain transition-opacity duration-200 motion-reduce:animate-none motion-reduce:transition-none",
									updating && "opacity-25",
								)}
							/>
							{updating && (
								<span
									role="status"
									className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-white/70 px-3 text-center backdrop-blur-[1px]"
								>
									<Loader2
										className="size-5 animate-spin text-primary"
										aria-hidden="true"
									/>
									<span className="text-xs font-medium text-foreground">
										{checkoutT("updatingQr")}
									</span>
								</span>
							)}
						</>
					) : (
						<span
							role="status"
							className="flex size-full flex-col items-center justify-center gap-2 bg-secondary/60 px-4 text-center"
						>
							<Loader2
								className="size-5 animate-spin text-primary"
								aria-hidden="true"
							/>
							<span className="text-xs font-medium text-muted-foreground">
								{checkoutT("preparingQr")}
							</span>
						</span>
					)}
				</div>
			</div>

			{order ? (
				<dl
					className={cn(
						"min-w-0 divide-y divide-border border-y border-border transition-opacity duration-200 motion-reduce:transition-none",
						updating && "opacity-50",
					)}
				>
					<CopyableDetailRow
						label={checkoutT("amount")}
						value={money(order.amountVnd)}
						copyText={String(order.amountVnd)}
						emphasized
						disabled={updating}
					/>
					<CopyableDetailRow
						label={checkoutT("memo")}
						value={order.memo}
						disabled={updating}
					/>
					<DetailRow label={checkoutT("bank")} value={order.bankName} />
					<CopyableDetailRow
						label={checkoutT("accountNumber")}
						value={order.accountNumber}
						disabled={updating}
					/>
					{order.accountHolder && (
						<DetailRow
							label={checkoutT("accountHolder")}
							value={order.accountHolder}
						/>
					)}
				</dl>
			) : (
				<DetailsSkeleton />
			)}
		</div>
	);
}
