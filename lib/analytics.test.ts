import { afterEach, describe, expect, it, vi } from "vitest";
import { track } from "./analytics";

function setupBrowser() {
	const trackMock = vi.fn();
	vi.stubGlobal("window", { umami: { track: trackMock } });
	vi.stubGlobal("document", { documentElement: { lang: "vi" } });
	return trackMock;
}

describe("track", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	it("sends the event with locale and custom data when configured", () => {
		const trackMock = setupBrowser();
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "site-1");

		track("cta_clicked", { location: "hero" });

		expect(trackMock).toHaveBeenCalledWith("cta_clicked", {
			locale: "vi",
			location: "hero",
		});
	});

	it("does nothing when the website id is missing", () => {
		const trackMock = setupBrowser();
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "");

		track("cta_clicked");

		expect(trackMock).not.toHaveBeenCalled();
	});

	it("does nothing before the tracker script loads", () => {
		vi.stubGlobal("window", {});
		vi.stubGlobal("document", { documentElement: { lang: "en" } });
		vi.stubEnv("NEXT_PUBLIC_UMAMI_WEBSITE_ID", "site-1");

		expect(() => track("cta_clicked")).not.toThrow();
	});
});
