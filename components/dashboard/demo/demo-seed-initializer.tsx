"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { useTourStore } from "@/components/dashboard/tour/store";
import type { Locale } from "@/lib/constants";
import { seedDemoStores } from "@/lib/demo-seed";

/**
 * Seeds guest demo data and auto-starts the tour for all dashboard pages.
 * Mounted before the page in the dashboard layout so this effect runs first.
 */
export function DemoSeedInitializer() {
	const user = useAuthStore((state) => state.user);
	const authLoading = useAuthStore((state) => state.loading);
	const locale = useLocale() as Locale;

	useEffect(() => {
		if (authLoading || user) return;
		seedDemoStores(locale);
		const tour = useTourStore.getState();
		if (tour.status === "idle") {
			tour.start();
		}
	}, [user, authLoading, locale]);

	return null;
}
