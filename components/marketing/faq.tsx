import { getTranslations } from "next-intl/server";
import { PrepaidFaq } from "@/components/dashboard/billing/prepaid-pricing";
import { Section } from "@/components/ui/section";

export async function Faq() {
	const t = await getTranslations("prepaidBilling");

	return (
		<Section id="faq" variant="secondary">
			<div className="mx-auto mb-12 max-w-2xl text-center">
				<h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl text-balance">
					{t("faqTitle")}
				</h2>
				<p className="text-lg text-muted-foreground">{t("faqSubtitle")}</p>
			</div>

			<div className="mx-auto max-w-3xl">
				<PrepaidFaq />
			</div>
		</Section>
	);
}
