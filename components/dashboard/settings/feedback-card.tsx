"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { FeedbackDialog } from "./feedback-dialog";

export function SettingsFeedbackCard() {
	const t = useTranslations("app.settings");
	const [open, setOpen] = useState(false);

	return (
		<section>
			<Card>
				<CardHeader>
					<CardTitle>{t("feedbackTitle")}</CardTitle>
					<CardDescription>{t("feedbackDescription")}</CardDescription>
				</CardHeader>
				<CardContent>
					<Button
						type="button"
						variant="outline"
						className="w-fit"
						onClick={() => setOpen(true)}
						aria-haspopup="dialog"
					>
						{t("feedbackButton")}
					</Button>
				</CardContent>
			</Card>

			<FeedbackDialog open={open} onOpenChange={setOpen} />
		</section>
	);
}
