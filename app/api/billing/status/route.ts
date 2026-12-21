import { NextResponse } from "next/server";
import { DATABASE_TABLES } from "@/lib/constants";
import { getRoomLimit, getUserEntitlement, isPaid } from "@/lib/entitlement";
import { getPendingOrder, toPublicOrder } from "@/lib/sepay/orders";
import { getSepayBankConfig } from "@/lib/sepay/provider";
import type { BillingStatus } from "@/lib/sepay/types";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function getBillingStatus() {
	try {
		const supabase = await createSupabaseServerClient();

		const {
			data: { user },
			error: authError,
		} = await supabase.auth.getUser();

		if (authError || !user) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const [roomCountResult, pending, entitlement] = await Promise.all([
			supabase
				.from(DATABASE_TABLES.ROOMS)
				.select("id", { count: "exact", head: true })
				.eq("user_id", user.id),
			getPendingOrder(supabase, user.id),
			getUserEntitlement(user.id, supabase),
		]);

		const { count, error: countError } = roomCountResult;
		if (countError) {
			throw countError;
		}

		const status: BillingStatus = {
			tier: entitlement?.tier ?? null,
			isPaid: isPaid(entitlement),
			roomLimit: getRoomLimit(entitlement),
			roomCount: count ?? 0,
			paidThrough: entitlement?.currentPeriodEnd ?? null,
			pendingOrder: pending
				? toPublicOrder(pending, getSepayBankConfig())
				: null,
		};

		return NextResponse.json(status, { status: 200 });
	} catch (err) {
		console.error("Billing status API Error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}

export const GET = getBillingStatus;
