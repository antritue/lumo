import { NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { DATABASE_TABLES } from "@/lib/constants";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function DELETE() {
	try {
		const supabase = await createSupabaseServerClient();

		const userId = await getAuthUserId(supabase);

		if (!userId) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const tables = [
			DATABASE_TABLES.RENT_PAYMENT_CHARGES,
			DATABASE_TABLES.RENT_PAYMENTS,
			DATABASE_TABLES.ROOM_SERVICE_OVERRIDES,
			DATABASE_TABLES.PROPERTY_SERVICES,
			DATABASE_TABLES.TENANTS,
			DATABASE_TABLES.ROOMS,
			DATABASE_TABLES.PROPERTIES,
			DATABASE_TABLES.USER_ENTITLEMENTS,
		];

		for (const table of tables) {
			const { error } = await supabase
				.from(table)
				.delete()
				.eq("user_id", userId);

			if (error) {
				throw error;
			}
		}

		const adminClient = createSupabaseAdminClient();
		const { error: deleteUserError } =
			await adminClient.auth.admin.deleteUser(userId);

		if (deleteUserError) {
			throw deleteUserError;
		}

		return new NextResponse(null, { status: 204 });
	} catch (err) {
		console.error("Delete account error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}
