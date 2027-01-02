export type AnalyticsProperty = string | number | boolean;

interface UmamiTracker {
	track: (event: string, data?: Record<string, AnalyticsProperty>) => void;
}

declare global {
	interface Window {
		umami?: UmamiTracker;
	}
}

export function track(event: string, data?: Record<string, AnalyticsProperty>) {
	if (!process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID) return;

	const locale = document.documentElement.lang;
	const payload = locale ? { locale, ...data } : data;

	window.umami?.track(event, payload);
}
