import { type NextRequest, NextResponse } from "next/server";
import { processTransfer } from "@/lib/sepay/payments";
import { verifySepayWebhookSignature } from "@/lib/sepay/provider";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { sepayWebhookPayloadSchema } from "@/lib/validations/sepay-webhook";

export async function handleSepayWebhook(request: NextRequest) {
	const rawBody = await request.text();
	const signature = request.headers.get("x-sepay-signature");
	const timestamp = request.headers.get("x-sepay-timestamp");

	const isValidSignature = verifySepayWebhookSignature({
		rawBody,
		signature,
		timestamp,
		secret: process.env.SEPAY_WEBHOOK_SECRET,
	});

	if (!isValidSignature) {
		return NextResponse.json({ success: false }, { status: 401 });
	}

	let body: unknown;
	try {
		body = JSON.parse(rawBody);
	} catch {
		return NextResponse.json({ success: false }, { status: 400 });
	}

	const validation = sepayWebhookPayloadSchema.safeParse(body);
	if (!validation.success) {
		return NextResponse.json({ success: false }, { status: 400 });
	}

	const payload = validation.data;

	try {
		const admin = createSupabaseAdminClient();
		const outcome = await processTransfer(admin, {
			source: "webhook",
			transactionId: String(payload.id),
			reference: payload.code ?? null,
			amountVnd: payload.transferAmount,
			bankReference: payload.referenceCode ?? null,
			transferType: payload.transferType,
			accountNumber: payload.accountNumber,
			subAccount: payload.subAccount,
			rawPayload: body,
		});

		return NextResponse.json({ success: outcome === "paid" }, { status: 200 });
	} catch (err) {
		console.error("SePay webhook error:", err);
		return NextResponse.json({ success: false }, { status: 500 });
	}
}

export const POST = handleSepayWebhook;
