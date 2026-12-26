import { getTranslations } from "next-intl/server";
import { PrepaidPricing } from "@/components/dashboard/billing/prepaid-pricing";
import { Section } from "@/components/ui/section";
import { FREE_ROOM_LIMIT } from "@/lib/constants";

export async function Pricing() {
	const t = await getTranslations("prepaidBilling");

	return (
		<Section id="pricing" variant="secondary">
			<div className="mx-auto mb-16 max-w-2xl text-center">
				<h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl text-balance">
					{t("title", { limit: FREE_ROOM_LIMIT })}
				</h2>
				<p className="text-lg text-muted-foreground">{t("subtitle")}</p>
			</div>

			<PrepaidPricing />
		</Section>
	);
}
