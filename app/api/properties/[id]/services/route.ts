import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthUserId } from "@/lib/auth";
import { DATABASE_TABLES } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { mapToCamelCase } from "@/lib/utils";
import { propertyServiceSchema } from "@/lib/validations/property-service";

function mapPropertyService(
	row: Record<string, unknown>,
): Record<string, unknown> {
	return mapToCamelCase(row);
}

export async function listPropertyServices(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const supabase = await createSupabaseServerClient();

		const userId = await getAuthUserId(supabase);

		if (!userId) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const { id: propertyId } = await params;

		const { data, error } = await supabase
			.from(DATABASE_TABLES.PROPERTY_SERVICES)
			.select()
			.order("service_name")
			.eq("property_id", propertyId)
			.eq("user_id", userId);

		if (error) {
			throw error;
		}

		return NextResponse.json(data.map(mapPropertyService), { status: 200 });
	} catch (err) {
		console.error("PropertyServices API Error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}

export async function createPropertyService(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const supabase = await createSupabaseServerClient();

		const userId = await getAuthUserId(supabase);

		if (!userId) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const { id: propertyId } = await params;
		const body = await request.json();

		const validation = propertyServiceSchema.safeParse(body);
		if (!validation.success) {
			return NextResponse.json(
				{ error: z.treeifyError(validation.error) },
				{ status: 400 },
			);
		}

		const {
			serviceName,
			unitLabel,
			pricingType,
			flatAmount,
			unitPrice,
			isMetered,
		} = validation.data;

		const row: Record<string, unknown> = {
			property_id: propertyId,
			service_name: serviceName,
			user_id: userId,
			pricing_type: pricingType,
			is_metered: isMetered ?? false,
		};
		if (unitLabel !== undefined) row.unit_label = unitLabel;
		if (flatAmount !== undefined) row.flat_amount = flatAmount;
		if (unitPrice !== undefined) row.unit_price = unitPrice;

		const { data, error } = await supabase
			.from(DATABASE_TABLES.PROPERTY_SERVICES)
			.insert(row)
			.select()
			.single();

		if (error) {
			if (error.code === "23505") {
				return NextResponse.json(
					{ error: "A service with this name already exists" },
					{ status: 409 },
				);
			}
			throw error;
		}

		return NextResponse.json(mapPropertyService(data), { status: 201 });
	} catch (err) {
		console.error("PropertyServices API Error:", err);
		return NextResponse.json(
			{ error: "Internal Server Error" },
			{ status: 500 },
		);
	}
}

export const GET = listPropertyServices;
export const POST = createPropertyService;
