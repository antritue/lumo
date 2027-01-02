import { type NextRequest, NextResponse } from "next/server";
import { trackServerEvent } from "@/lib/analytics-server";
import { LOCALE_COOKIE_NAME } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const NEW_USER_WINDOW_MS = 60_000;

export async function handleAuthCallback(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get("code");

	if (code) {
		const supabase = await createSupabaseServerClient();
		const { data } = await supabase.auth.exchangeCodeForSession(code);
		const user = data?.user;

		if (user) {
			const isNewUser =
				Date.now() - new Date(user.created_at).getTime() < NEW_USER_WINDOW_MS;
			const locale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;

			await trackServerEvent({
				event: isNewUser ? "signup_completed" : "signin_completed",
				url: "/dashboard",
				data: locale ? { locale } : undefined,
			});
		}
	}

	// URL to redirect to after sign in process completes
	return NextResponse.redirect(new URL("/dashboard", request.url));
}

export const GET = handleAuthCallback;
