import type { SupabaseClient } from "@supabase/supabase-js";
import {
	DATABASE_TABLES,
	FREE_ROOM_LIMIT,
	type PrepaidPlan,
} from "@/lib/constants";
import { mapToCamelCase } from "@/lib/utils";

export interface UserEntitlement {
	id: string;
	userId: string;
	tier: PrepaidPlan;
	currentPeriodEnd: string | null;
}

/**
 * Fetch the current user's entitlement row (null when free). Throws when the
 * query fails so a storage error is not mistaken for a free plan.
 */
export async function getUserEntitlement(
	userId: string,
	supabase: SupabaseClient,
): Promise<UserEntitlement | null> {
	const { data, error } = await supabase
		.from(DATABASE_TABLES.USER_ENTITLEMENTS)
		.select("*")
		.eq("user_id", userId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!data) {
		return null;
	}

	return mapToCamelCase(data) as UserEntitlement;
}

/**
 * Whether an entitlement currently grants unlimited rooms: Plus is active while
 * the paid period has not ended.
 */
export function isPaid(entitlement: UserEntitlement | null): boolean {
	if (!entitlement || entitlement.currentPeriodEnd === null) {
		return false;
	}

	return new Date(entitlement.currentPeriodEnd) > new Date();
}

/**
 * Room limit for an entitlement: null (unlimited) when paid, FREE_ROOM_LIMIT otherwise.
 */
export function getRoomLimit(
	entitlement: UserEntitlement | null,
): number | null {
	return isPaid(entitlement) ? null : FREE_ROOM_LIMIT;
}

/**
 * Whether a room is past the free plan's payment-enabled rooms: the first
 * FREE_ROOM_LIMIT rooms by created_at stay open, later ones are locked.
 * Paid users are never locked.
 */
export async function isRoomPaymentLocked(
	entitlement: UserEntitlement | null,
	userId: string,
	roomId: string,
	supabase: SupabaseClient,
): Promise<boolean> {
	if (isPaid(entitlement)) {
		return false;
	}

	const { data, error } = await supabase
		.from(DATABASE_TABLES.ROOMS)
		.select("id")
		.eq("user_id", userId)
		.order("created_at", { ascending: true })
		.order("id", { ascending: true })
		.limit(FREE_ROOM_LIMIT);

	if (error) {
		throw error;
	}

	return !(data ?? []).some((room) => room.id === roomId);
}
