"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "./use-auth";

export function useAuthActions() {
	const { signInWithGoogle, signOut } = useAuth();
	const t = useTranslations("auth");
	const [errorOpen, setErrorOpen] = useState(false);

	const execute = async (action: () => Promise<void>) => {
		try {
			await action();
		} catch (error) {
			console.error("Auth error:", error);
			setErrorOpen(true);
		}
	};

	return {
		signIn: () => execute(signInWithGoogle),
		signOut: () => execute(signOut),
		errorDialog: {
			open: errorOpen,
			onOpenChange: setErrorOpen,
			title: t("error.title"),
			description: t("error.description"),
		},
	};
}
