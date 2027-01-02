import type { AnalyticsProperty } from "./analytics";

const UMAMI_SEND_ENDPOINT = "https://gateway.umami.is/api/send";
const DEFAULT_HOSTNAME = "www.lumo.homes";
const DEFAULT_USER_AGENT = "Lumo-Server";

interface ServerEvent {
	event: string;
	url: string;
	data?: Record<string, AnalyticsProperty>;
}

function getHostname(): string {
	if (
		process.env.VERCEL_ENV &&
		process.env.VERCEL_ENV !== "production" &&
		process.env.VERCEL_URL
	) {
		return process.env.VERCEL_URL;
	}

	const baseUrl =
		process.env.NEXT_PUBLIC_BASE_URL || `https://${DEFAULT_HOSTNAME}`;
	return new URL(baseUrl).hostname;
}

export async function trackServerEvent({ event, url, data }: ServerEvent) {
	const website = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
	if (!website) return;

	try {
		await fetch(UMAMI_SEND_ENDPOINT, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"User-Agent": DEFAULT_USER_AGENT,
			},
			signal: AbortSignal.timeout(3000),
			body: JSON.stringify({
				type: "event",
				payload: {
					website,
					hostname: getHostname(),
					url,
					name: event,
					data,
				},
			}),
		});
	} catch (error) {
		console.error("Failed to send analytics event:", error);
	}
}
