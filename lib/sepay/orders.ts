import type { SupabaseClient } from "@supabase/supabase-js";
import {
	DATABASE_TABLES,
	PREPAID_PLANS,
	type PrepaidPlan,
} from "@/lib/constants";
import {
	buildVietQrUrl,
	generateOrderReference,
	getReceivingAccount,
	type SepayBankConfig,
} from "@/lib/sepay/provider";
import { type BillingOrder, PG_UNIQUE_VIOLATION } from "@/lib/sepay/types";

export interface OrderRow {
	id: string;
	user_id: string;
	reference: string;
	plan: PrepaidPlan;
	amount_vnd: number;
	status: "pending" | "paid" | "cancelled";
	created_at: string;
	paid_at: string | null;
	paid_transaction_source: "webhook" | "api" | null;
	paid_transaction_id: string | null;
	paid_bank_reference: string | null;
}

export function toPublicOrder(
	order: OrderRow,
	bankConfig: SepayBankConfig,
): BillingOrder {
	return {
		id: order.id,
		plan: order.plan,
		amountVnd: order.amount_vnd,
		qrUrl: buildVietQrUrl(order.amount_vnd, order.reference, bankConfig),
		bankName: bankConfig.bankName,
		accountNumber: getReceivingAccount(bankConfig),
		accountHolder: bankConfig.accountHolder,
		memo: order.reference,
		createdAt: order.created_at,
	};
}

export async function getPendingOrder(
	admin: SupabaseClient,
	userId: string,
): Promise<OrderRow | null> {
	const { data, error } = await admin
		.from(DATABASE_TABLES.ORDERS)
		.select("*")
		.eq("user_id", userId)
		.eq("status", "pending")
		.maybeSingle();

	if (error) {
		throw error;
	}

	return data as OrderRow | null;
}

async function createPendingOrder(
	admin: SupabaseClient,
	userId: string,
	plan: PrepaidPlan,
): Promise<OrderRow> {
	for (let attempt = 0; attempt < 3; attempt++) {
		const reference = generateOrderReference();
		const { data, error } = await admin
			.from(DATABASE_TABLES.ORDERS)
			.insert([
				{
					user_id: userId,
					reference,
					plan,
					amount_vnd: PREPAID_PLANS[plan].amountVnd,
				},
			])
			.select("*")
			.single();

		if (!error) {
			return data as OrderRow;
		}

		if (error.code !== PG_UNIQUE_VIOLATION) {
			throw error;
		}

		// A unique violation means either the generated reference collided with
		// an existing order, or a concurrent request created this user's pending
		// order first. Reuse that pending order; otherwise retry with a fresh
		// reference.
		const pending = await getPendingOrder(admin, userId);
		if (pending) {
			return pending;
		}
	}

	throw new Error("Could not create a unique order reference");
}

export async function cancelPendingOrder(
	admin: SupabaseClient,
	userId: string,
): Promise<boolean> {
	const { data, error } = await admin
		.from(DATABASE_TABLES.ORDERS)
		.update({ status: "cancelled" })
		.eq("user_id", userId)
		.eq("status", "pending")
		.select("id")
		.maybeSingle();

	if (error) {
		throw error;
	}

	return data !== null;
}

export async function getOrCreatePendingOrder(
	admin: SupabaseClient,
	userId: string,
	plan: PrepaidPlan,
): Promise<OrderRow> {
	const pending = await getPendingOrder(admin, userId);

	if (!pending) {
		return createPendingOrder(admin, userId, plan);
	}

	return pending.plan === plan
		? pending
		: updatePendingOrderPlan(admin, pending, plan);
}

async function updatePendingOrderPlan(
	admin: SupabaseClient,
	pending: OrderRow,
	plan: PrepaidPlan,
): Promise<OrderRow> {
	const { data, error } = await admin
		.from(DATABASE_TABLES.ORDERS)
		.update({
			plan,
			amount_vnd: PREPAID_PLANS[plan].amountVnd,
		})
		.eq("id", pending.id)
		.eq("status", "pending")
		.select("*")
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!data) {
		throw new Error("Pending order is no longer available");
	}

	return data as OrderRow;
}
