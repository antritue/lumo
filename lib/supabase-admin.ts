import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
	throw new Error("Supabase admin environment variables are missing.");
}

// Admin client using the secret key (service_role role) — server-side only, never exposed to the client.
// Required for operations like deleting auth.users records.
export const createSupabaseAdminClient = () => {
	return createClient(supabaseUrl, supabaseSecretKey, {
		auth: {
			autoRefreshToken: false,
			persistSession: false,
		},
	});
};
