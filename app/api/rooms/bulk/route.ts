import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DATABASE_TABLES } from "@/lib/constants";
import { getRoomLimit, getUserEntitlement } from "@/lib/entitlement";
import { getNextRoomNumber } from "@/lib/rooms";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { mapToCamelCase } from "@/lib/utils";
import { bulkRoomSchema } from "@/lib/validations/room";

export async function createRooms(request: NextRequest) {
	try {
		const supabase = await createSupabaseServerClient();

		const {
			data: { user },
			error: authError,
		} = await supabase.auth.getUser();

		if (authError || !user) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const body = await request.json();

		const validation = bulkRoomSchema.safeParse(body);
		if (!validation.success) {
			return NextResponse.json(
				{ error: z.treeifyError(validation.error) },
				{ status: 400 },
			);
		}

		const { propertyId, count, monthlyRent } = validation.data;

		const { data: property, error: propertyError } = await supabase
			.from(DATABASE_TABLES.PROPERTIES)
			.select("id")
			.eq("id", propertyId)
			.eq("user_id", user.id)
			.single();

		if (propertyError || !property) {
			return NextResponse.json(
				{ error: "Property not found" },
				{ status: 404 },
			);
		}

		const entitlement = await getUserEntitlement(user.id, supabase);
		const roomLimit = getRoomLimit(entitlement);

		const { data: existingRooms, error: existingError } = await supabase
			.from(DATABASE_TABLES.ROOMS)
			.select("name, property_id")
			.eq("user_id", user.id);

		if (existingError) {
			throw existingError;
		}

		const userRooms = existingRooms ?? [];

		if (roomLimit !== null && userRooms.length + count > roomLimit) {
			return NextResponse.json(
				{ error: "ROOM_LIMIT_REACHED" },
				{ status: 403 },
			);
		}

		const start = getNextRoomNumber(
			userRooms
				.filter((room) => room.property_id === propertyId)
				.map((room) => room.name),
		);

		const rooms = Array.from({ length: count }, (_, index) => ({
			name: String(start + index),
			property_id: propertyId,
			user_id: user.id,
			monthly_rent: monthlyRent ?? null,
		}));

		const { data, error } = await supabase
			.from(DATABASE_TABLES.ROOMS)
			.insert(rooms)
			.select();

		if (error) {
			throw error;
		}

		return NextResponse.json((data ?? []).map(mapToCamelCase), {
			status: 201,
		});
	} catch (err) {
		console.error("Rooms API Error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}

export const POST = createRooms;
