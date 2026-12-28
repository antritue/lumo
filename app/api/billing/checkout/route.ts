import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUserId } from "@/lib/auth";
import {
	cancelPendingOrder,
	getOrCreatePendingOrder,
	toPublicOrder,
} from "@/lib/sepay/orders";
import { getSepayBankConfig } from "@/lib/sepay/provider";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { checkoutSchema } from "@/lib/validations/checkout";

export async function createCheckout(request: NextRequest) {
	try {
		const supabase = await createSupabaseServerClient();

		const userId = await getAuthUserId(supabase);

		if (!userId) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const body = await request.json();

		const validation = checkoutSchema.safeParse(body);
		if (!validation.success) {
			return NextResponse.json(
				{ error: z.treeifyError(validation.error) },
				{ status: 400 },
			);
		}

		const bankConfig = getSepayBankConfig();

		const admin = createSupabaseAdminClient();
		const order = await getOrCreatePendingOrder(
			admin,
			userId,
			validation.data.plan,
		);

		return NextResponse.json(
			{ order: toPublicOrder(order, bankConfig) },
			{ status: 200 },
		);
	} catch (err) {
		console.error("Checkout API Error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}

export async function cancelCheckout() {
	try {
		const supabase = await createSupabaseServerClient();

		const userId = await getAuthUserId(supabase);

		if (!userId) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const admin = createSupabaseAdminClient();
		const cancelled = await cancelPendingOrder(admin, userId);

		return NextResponse.json({ cancelled }, { status: 200 });
	} catch (err) {
		console.error("Cancel checkout API Error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}

export const POST = createCheckout;
export const DELETE = cancelCheckout;
