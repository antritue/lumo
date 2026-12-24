import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

function getBrowserClient(): SupabaseClient | null {
	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

	if (!supabaseUrl || !supabaseKey) {
		return null;
	}

	return createBrowserClient(supabaseUrl, supabaseKey);
}

export function subscribeToOrderUpdates(
	orderId: string,
	onChange: () => void,
): () => void {
	const client = getBrowserClient();
	if (!client) {
		return () => {};
	}

	const channel = client
		.channel(`billing-order-${orderId}`)
		.on(
			"postgres_changes",
			{
				event: "UPDATE",
				schema: "public",
				table: "orders",
				filter: `id=eq.${orderId}`,
			},
			(payload) => {
				if (payload.new?.status === "pending") return;
				onChange();
			},
		)
		.subscribe((status) => {
			if (status === "SUBSCRIBED") {
				onChange();
			}
		});

	return () => {
		void client.removeChannel(channel);
	};
}
