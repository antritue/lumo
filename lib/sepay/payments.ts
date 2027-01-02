import type { SupabaseClient } from "@supabase/supabase-js";
import { trackServerEvent } from "@/lib/analytics-server";
import { DATABASE_TABLES, PREPAID_PLANS } from "@/lib/constants";
import type { OrderRow } from "@/lib/sepay/orders";
import { getSepayBankConfig } from "@/lib/sepay/provider";
import { PG_UNIQUE_VIOLATION } from "@/lib/sepay/types";

type PaymentOutcome =
	"paid" | "second_payment" | "wrong_amount" | "unmatched" | "cancelled_order";

interface TransferInput {
	source: "webhook" | "api";
	transactionId: string;
	reference: string | null;
	amountVnd: number;
	bankReference: string | null;
	transferType: string;
	accountNumber: string | null;
	subAccount: string | null;
	rawPayload: unknown;
}

async function getOrderById(
	admin: SupabaseClient,
	orderId: string,
): Promise<OrderRow | null> {
	const { data, error } = await admin
		.from(DATABASE_TABLES.ORDERS)
		.select("*")
		.eq("id", orderId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	return data as OrderRow | null;
}

async function getOrderByReference(
	admin: SupabaseClient,
	reference: string,
): Promise<OrderRow | null> {
	const { data, error } = await admin
		.from(DATABASE_TABLES.ORDERS)
		.select("*")
		.eq("reference", reference.toUpperCase())
		.maybeSingle();

	if (error) {
		throw error;
	}

	return data as OrderRow | null;
}

async function activateOrder(
	admin: SupabaseClient,
	order: OrderRow,
	input: TransferInput,
): Promise<boolean> {
	const { data, error } = await admin.rpc("activate_paid_order", {
		p_order_id: order.id,
		p_transaction_source: input.source,
		p_transaction_id: input.transactionId,
		p_bank_reference: input.bankReference,
		p_months: PREPAID_PLANS[order.plan].months,
	});

	if (error) {
		throw error;
	}

	return (data as { activated?: boolean } | null)?.activated === true;
}

function isSameTransfer(order: OrderRow, input: TransferInput) {
	if (
		order.paid_transaction_source === input.source &&
		order.paid_transaction_id === input.transactionId
	) {
		return true;
	}

	if (!order.paid_bank_reference || !input.bankReference) {
		return false;
	}

	return (
		order.paid_bank_reference === input.bankReference &&
		order.amount_vnd === input.amountVnd
	);
}

function paidOutcome(
	order: OrderRow | null,
	input: TransferInput,
): PaymentOutcome {
	return order?.status === "paid" && isSameTransfer(order, input)
		? "paid"
		: "second_payment";
}

async function recordPaymentEvent(
	admin: SupabaseClient,
	input: TransferInput,
	orderId: string | null,
	outcome: PaymentOutcome,
): Promise<PaymentOutcome> {
	const { data, error } = await admin
		.from(DATABASE_TABLES.PAYMENT_EVENTS)
		.insert([
			{
				source: input.source,
				source_id: input.transactionId,
				bank_reference: input.bankReference,
				reference: input.reference,
				amount_vnd: input.amountVnd,
				order_id: orderId,
				outcome,
				raw_payload: input.rawPayload,
			},
		])
		.select("outcome")
		.single();

	if (!error) {
		return data.outcome as PaymentOutcome;
	}

	if (error.code !== PG_UNIQUE_VIOLATION) {
		throw error;
	}

	const existing = await admin
		.from(DATABASE_TABLES.PAYMENT_EVENTS)
		.select("outcome")
		.eq("source", input.source)
		.eq("source_id", input.transactionId)
		.single();

	if (existing.error) {
		throw existing.error;
	}

	return existing.data.outcome as PaymentOutcome;
}

async function settlePendingOrder(
	admin: SupabaseClient,
	order: OrderRow,
	input: TransferInput,
): Promise<PaymentOutcome> {
	if (await activateOrder(admin, order, input)) {
		await trackServerEvent({
			event: "checkout_completed",
			url: "/dashboard/settings",
			data: { plan: order.plan, amount_vnd: order.amount_vnd },
		});
		return "paid";
	}

	return paidOutcome(await getOrderById(admin, order.id), input);
}

export async function processTransfer(
	admin: SupabaseClient,
	input: TransferInput,
): Promise<PaymentOutcome> {
	const bankConfig = getSepayBankConfig();

	if (
		input.transferType !== "in" ||
		!input.reference ||
		input.accountNumber !== bankConfig.mainAccountNumber ||
		// A missing subAccount is a direct main-account transfer; otherwise
		// the transfer's subAccount must match the configured virtual account.
		(input.subAccount !== null &&
			input.subAccount !== bankConfig.virtualAccount)
	) {
		return recordPaymentEvent(admin, input, null, "unmatched");
	}

	const order = await getOrderByReference(admin, input.reference);

	if (!order) {
		return recordPaymentEvent(admin, input, null, "unmatched");
	}

	if (order.status === "cancelled") {
		return recordPaymentEvent(admin, input, order.id, "cancelled_order");
	}

	if (order.status === "paid") {
		return recordPaymentEvent(
			admin,
			input,
			order.id,
			paidOutcome(order, input),
		);
	}

	if (input.amountVnd !== order.amount_vnd) {
		return recordPaymentEvent(admin, input, order.id, "wrong_amount");
	}

	const outcome = await settlePendingOrder(admin, order, input);
	return recordPaymentEvent(admin, input, order.id, outcome);
}
