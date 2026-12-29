"use client";

import { useTranslations } from "next-intl";
import { type SubmitEvent, useEffect, useState } from "react";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { DialogActions } from "@/components/shared/dialog-actions";
import { DialogFormField } from "@/components/shared/dialog-form-field";
import { DialogFormGroup } from "@/components/shared/dialog-form-group";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { OutcomeDialogContent } from "@/components/shared/outcome-dialog";
import { useDialogSubmission } from "@/components/shared/use-dialog-submission";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn, isValidEmail } from "@/lib/utils";

const FEEDBACK_TYPES = ["bug", "feature", "other"] as const;
type FeedbackType = (typeof FEEDBACK_TYPES)[number];

interface FeedbackDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function FeedbackDialog({ open, onOpenChange }: FeedbackDialogProps) {
	const t = useTranslations("app.feedback");
	const sharedT = useTranslations("app.shared.dialog");
	const user = useAuthStore((state) => state.user);

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [type, setType] = useState<FeedbackType>("bug");
	const [message, setMessage] = useState("");
	const [submitted, setSubmitted] = useState(false);
	const [errorOpen, setErrorOpen] = useState(false);

	const resetForm = () => {
		setSubmitted(false);
		setErrorOpen(false);
		setName(user?.user_metadata?.full_name ?? "");
		setEmail(user?.email ?? "");
		setType("bug");
		setMessage("");
	};

	const { isSubmitting, execute, handleOpenChange } = useDialogSubmission(
		open,
		onOpenChange,
		{ onClose: resetForm },
	);

	useEffect(() => {
		if (user) {
			setName(user.user_metadata?.full_name ?? "");
			setEmail(user.email ?? "");
		}
	}, [user]);

	const trimmedEmail = email.trim();
	const emailIsValid = trimmedEmail === "" || isValidEmail(trimmedEmail);
	const emailErrorId = "feedback-email-error";

	const handleSubmit = async (e: SubmitEvent) => {
		e.preventDefault();
		if (!name.trim() || !trimmedEmail || !emailIsValid || !message.trim())
			return;

		await execute(
			async () => {
				const res = await fetch("/api/feedback", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ name, email: trimmedEmail, type, message }),
					credentials: "include",
				});

				if (!res.ok) {
					throw new Error("Failed to send feedback");
				}

				setSubmitted(true);
			},
			{
				closeOnSuccess: false,
				onError: () => setErrorOpen(true),
			},
		);
	};

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent
					className={cn(
						"max-h-[90dvh] overflow-y-auto",
						submitted ? "sm:max-w-md" : "w-[calc(100%-2rem)] sm:max-w-lg",
					)}
					aria-busy={isSubmitting || undefined}
				>
					{submitted ? (
						<OutcomeDialogContent
							tone="success"
							title={t("thankYouTitle")}
							description={t("thankYouMessage")}
							actionLabel={sharedT("close")}
							onAction={() => handleOpenChange(false)}
						/>
					) : (
						<>
							<DialogHeader>
								<DialogTitle>{t("listTitle")}</DialogTitle>
								<DialogDescription>{t("subtitle")}</DialogDescription>
							</DialogHeader>

							<form onSubmit={handleSubmit} className="space-y-5">
								<DialogFormField id="feedback-name" label={t("nameLabel")}>
									<Input
										id="feedback-name"
										autoComplete="name"
										value={name}
										onChange={(e) => setName(e.target.value)}
										placeholder={t("namePlaceholder")}
										disabled={isSubmitting}
										required
									/>
								</DialogFormField>

								<DialogFormField
									id="feedback-email"
									label={t("emailLabel")}
									error={!emailIsValid ? t("emailInvalid") : undefined}
									errorId={emailErrorId}
								>
									<Input
										id="feedback-email"
										type="email"
										autoComplete="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder={t("emailPlaceholder")}
										disabled={isSubmitting}
										required
										aria-invalid={!emailIsValid}
										aria-describedby={emailIsValid ? undefined : emailErrorId}
									/>
								</DialogFormField>

								<DialogFormGroup
									label={t("typeLabel")}
									contentClassName="flex flex-wrap gap-x-4 gap-y-2"
								>
									{FEEDBACK_TYPES.map((feedbackType) => (
										<label
											key={feedbackType}
											className="flex items-center gap-2 text-sm cursor-pointer"
										>
											<input
												type="radio"
												name="feedback-type"
												value={feedbackType}
												checked={type === feedbackType}
												onChange={() => setType(feedbackType)}
												disabled={isSubmitting}
												className="h-4 w-4 accent-primary"
											/>
											{t(
												`type${feedbackType.charAt(0).toUpperCase() + feedbackType.slice(1)}`,
											)}
										</label>
									))}
								</DialogFormGroup>

								<DialogFormField
									id="feedback-message"
									label={t("messageLabel")}
								>
									<Textarea
										id="feedback-message"
										value={message}
										onChange={(e) => setMessage(e.target.value)}
										placeholder={t("messagePlaceholder")}
										disabled={isSubmitting}
										required
										rows={5}
									/>
								</DialogFormField>

								<DialogActions
									primaryLabel={t("submit")}
									pendingLabel={t("submitting")}
									cancelLabel={t("cancel")}
									isSubmitting={isSubmitting}
									primaryDisabled={!emailIsValid}
									onCancel={() => handleOpenChange(false)}
								/>
							</form>
						</>
					)}
				</DialogContent>
			</Dialog>

			<ErrorDialog
				open={errorOpen}
				onOpenChange={setErrorOpen}
				title={t("errorTitle")}
				description={t("errorDescription")}
			/>
		</>
	);
}
