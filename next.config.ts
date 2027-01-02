import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n.ts");

const nextConfig: NextConfig = {
	agentRules: false,
	experimental: {
		agentUpgrade: false,
	},
	async rewrites() {
		return [
			{
				source: "/stats/script.js",
				destination: "https://cloud.umami.is/script.js",
			},
			{
				source: "/stats/api/send",
				destination: "https://gateway.umami.is/api/send",
			},
		];
	},
};

export default withNextIntl(nextConfig);
