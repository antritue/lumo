import type { PrepaidPlan } from "@/lib/constants";

/** PostgreSQL SQLSTATE for unique_violation; duplicate inserts are replayed. */
export const PG_UNIQUE_VIOLATION = "23505";

export interface BillingOrder {
	id: string;
	plan: PrepaidPlan;
	amountVnd: number;
	qrUrl: string;
	bankName: string;
	accountNumber: string;
	accountHolder: string | null;
	memo: string;
	createdAt: string;
}

export interface BillingSummary {
	tier: PrepaidPlan | null;
	isPaid: boolean;
	roomLimit: number | null;
	roomCount: number;
	paidThrough: string | null;
}

export interface BillingStatus extends BillingSummary {
	pendingOrder: BillingOrder | null;
}
