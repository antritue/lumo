"use client";

import { Plus, UserMinus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { RoomTenantState } from "@/components/dashboard/tenants/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface RoomTenantRowProps {
	state: RoomTenantState;
	onAdd: () => void;
	onRemove: () => void;
	onRetry: () => void;
}

export function RoomTenantRow({
	state,
	onAdd,
	onRemove,
	onRetry,
}: RoomTenantRowProps) {
	const t = useTranslations("app.rooms");

	switch (state.type) {
		case "loading":
			return (
				<div className="flex h-6 items-center gap-2">
					<Skeleton className="h-4 w-24" />
					<Skeleton className="h-4 w-32" />
				</div>
			);

		case "failed":
			return (
				<div className="flex h-6 items-center gap-2">
					<span className="text-destructive">
						{t("details.tenantLoadFailed")}
					</span>
					<button
						type="button"
						onClick={onRetry}
						className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
					>
						{t("details.retry")}
					</button>
				</div>
			);

		case "vacant":
			return (
				<div className="flex min-w-0 items-center gap-3">
					<p className="min-w-0 leading-6 text-muted-foreground">
						{t("emptyTenant")}
					</p>
					<div className="flex-1" />
					<button
						type="button"
						onClick={onAdd}
						aria-label={t("addTenant")}
						className="flex items-center justify-center h-6 w-6 shrink-0 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					>
						<Plus className="h-4 w-4" />
					</button>
				</div>
			);

		case "occupied": {
			const contacts = [state.tenant.phone, state.tenant.email].filter(
				(value): value is string => Boolean(value),
			);

			return (
				<div className="flex min-w-0 items-center gap-3">
					<p className="min-w-0 break-words leading-6">
						<span className="font-medium text-foreground">
							{state.tenant.fullName}
						</span>
						{contacts.map((contact) => (
							<span key={contact}>
								<span aria-hidden="true"> · </span>
								{contact}
							</span>
						))}
					</p>
					<div className="flex-1" />
					<button
						type="button"
						onClick={onRemove}
						aria-label={t("removeTenant")}
						className="flex items-center justify-center h-6 w-6 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-destructive transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					>
						<UserMinus className="h-4 w-4" />
					</button>
				</div>
			);
		}
	}
}
