import { Inter } from "next/font/google";
import Script from "next/script";
import { cn } from "@/lib/utils";
import "./globals.css";
import { getAppLocale } from "@/lib/app-locale";

const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const umamiDomain =
	process.env.VERCEL_ENV === "production"
		? new URL(process.env.NEXT_PUBLIC_BASE_URL || "https://www.lumo.homes")
				.hostname
		: undefined;

const inter = Inter({
	variable: "--font-inter",
	subsets: ["latin", "vietnamese"],
	display: "swap",
});

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const locale = await getAppLocale();

	return (
		<html lang={locale} suppressHydrationWarning data-scroll-behavior="smooth">
			<body
				className={cn(
					"min-h-screen bg-background font-sans antialiased",
					inter.variable,
				)}
			>
				{children}
				{umamiWebsiteId && (
					<Script
						src="/stats/script.js"
						strategy="afterInteractive"
						data-host-url="/stats"
						data-website-id={umamiWebsiteId}
						data-domains={umamiDomain}
						data-exclude-search="true"
					/>
				)}
			</body>
		</html>
	);
}
