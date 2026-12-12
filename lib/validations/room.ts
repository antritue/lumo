import { z } from "zod";
import { MAX_BULK_ROOM_COUNT } from "@/lib/constants";

const monthlyRentSchema = z
	.number()
	.positive("Monthly rent must be positive")
	.nullable()
	.optional();

export const roomSchema = z.object({
	name: z.string().min(1, "Room name is required"),
	propertyId: z.uuid("Property ID must be a valid UUID"),
	monthlyRent: monthlyRentSchema,
	notes: z.string().nullable().optional(),
});

export const bulkRoomSchema = z.object({
	propertyId: z.uuid("Property ID must be a valid UUID"),
	count: z
		.number()
		.int("Count must be a whole number")
		.min(1, "Count must be at least 1")
		.max(MAX_BULK_ROOM_COUNT, `Count must be at most ${MAX_BULK_ROOM_COUNT}`),
	monthlyRent: monthlyRentSchema,
});
