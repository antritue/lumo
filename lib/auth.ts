import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Returns the authenticated user's id from verified JWT claims, or null when
 * the request has no valid session. `getClaims()` verifies asymmetric JWTs
 * against the cached JWKS, avoiding `getUser()`'s network round trip.
 */
export async function getAuthUserId(
	supabase: SupabaseClient,
): Promise<string | null> {
	const { data, error } = await supabase.auth.getClaims();

	if (error) {
		return null;
	}

	return data?.claims.sub ?? null;
}
