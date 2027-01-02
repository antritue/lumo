import { afterEach, describe, expect, it, vi } from "vitest";
import { trackServerEvent } from "./analytics-server";

describe("trackServerEvent", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("posts the event to the Umami gateway when configured", async () => {
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "site-1");
		vi.stubEnv("NEXT_PUBLIC_BASE_URL", "https://www.lumo.homes");
		vi.stubEnv("VERCEL_ENV", "production");
		vi.stubEnv("VERCEL_URL", "lumo-production.vercel.app");
		const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
		vi.stubGlobal("fetch", fetchMock);

		await trackServerEvent({
			event: "signup_completed",
			url: "/dashboard",
			data: { locale: "en" },
		});

		expect(fetchMock).toHaveBeenCalledWith(
			"https://gateway.umami.is/api/send",
			expect.objectContaining({
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"User-Agent": "Lumo-Server",
				},
				body: JSON.stringify({
					type: "event",
					payload: {
						website: "site-1",
						hostname: "www.lumo.homes",
						url: "/dashboard",
						name: "signup_completed",
						data: { locale: "en" },
					},
				}),
			}),
		);
	});

	it("uses the Vercel deployment URL for preview deployments", async () => {
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "site-1");
		vi.stubEnv("NEXT_PUBLIC_BASE_URL", "http://localhost:3000");
		vi.stubEnv("VERCEL_ENV", "preview");
		vi.stubEnv("VERCEL_URL", "lumo-preview.vercel.app");
		const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
		vi.stubGlobal("fetch", fetchMock);

		await trackServerEvent({ event: "signup_completed", url: "/dashboard" });

		const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
		expect(JSON.parse(String(init.body)).payload.hostname).toBe(
			"lumo-preview.vercel.app",
		);
	});

	it("falls back to the default hostname when no base URL is set", async () => {
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "site-1");
		vi.stubEnv("NEXT_PUBLIC_BASE_URL", "");
		vi.stubEnv("VERCEL_ENV", "");
		vi.stubEnv("VERCEL_URL", "");
		const fetchMock = vi.fn().mockResolvedValue(new Response("{}"));
		vi.stubGlobal("fetch", fetchMock);

		await trackServerEvent({ event: "signup_completed", url: "/dashboard" });

		const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
		expect(JSON.parse(String(init.body)).payload.hostname).toBe(
			"www.lumo.homes",
		);
	});

	it("does nothing when the website id is missing", async () => {
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "");
		const fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);

		await trackServerEvent({ event: "signup_completed", url: "/dashboard" });

		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("logs and swallows fetch failures", async () => {
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "site-1");
		vi.stubGlobal(
			"fetch",
			vi.fn().mockRejectedValue(new Error("network down")),
		);
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		await expect(
			trackServerEvent({ event: "signup_completed", url: "/dashboard" }),
		).resolves.toBeUndefined();
		expect(errorSpy).toHaveBeenCalled();
	});
});
