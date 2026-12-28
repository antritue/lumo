"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { type SubmitEvent, useEffect, useState } from "react";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { ErrorDialog } from "@/components/shared/error-dialog";
import { Button } from "@/components/ui/button";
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
	const user = useAuthStore((state) => state.user);

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [type, setType] = useState<FeedbackType>("bug");
	const [message, setMessage] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [submitted, setSubmitted] = useState(false);
	const [errorOpen, setErrorOpen] = useState(false);

	useEffect(() => {
		if (user) {
			setName(user.user_metadata?.full_name ?? "");
			setEmail(user.email ?? "");
		}
	}, [user]);

	const resetForm = () => {
		setSubmitted(false);
		setErrorOpen(false);
		setName(user?.user_metadata?.full_name ?? "");
		setEmail(user?.email ?? "");
		setType("bug");
		setMessage("");
	};

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen && submitting) return;
		if (!nextOpen) resetForm();
		onOpenChange(nextOpen);
	};

	const trimmedEmail = email.trim();
	const emailIsValid = trimmedEmail === "" || isValidEmail(trimmedEmail);

	const handleSubmit = async (e: SubmitEvent) => {
		e.preventDefault();
		if (!name.trim() || !trimmedEmail || !emailIsValid || !message.trim())
			return;

		setSubmitting(true);
		try {
			const res = await fetch("/api/feedback", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name, email: trimmedEmail, type, message }),
				credentials: "include",
			});

			if (!res.ok) {
				setErrorOpen(true);
				return;
			}

			setSubmitted(true);
		} catch {
			setErrorOpen(true);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogContent
					className={cn(
						"max-h-[90dvh] overflow-y-auto",
						submitted ? "sm:max-w-md" : "w-[calc(100%-2rem)] sm:max-w-lg",
					)}
				>
					{submitted ? (
						<>
							<DialogHeader>
								<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
									<CheckCircle2 className="h-6 w-6 text-primary" />
								</div>
								<DialogTitle className="text-center">
									{t("thankYouTitle")}
								</DialogTitle>
								<DialogDescription className="sr-only">
									{t("thankYouTitle")}
								</DialogDescription>
							</DialogHeader>
							<p className="text-center text-sm text-muted-foreground leading-relaxed">
								{t("thankYouMessage")}
							</p>
							<div className="flex justify-center pt-2">
								<Button onClick={resetForm} className="w-full" autoFocus>
									{t("sendAnother")}
								</Button>
							</div>
						</>
					) : (
						<>
							<DialogHeader>
								<DialogTitle>{t("listTitle")}</DialogTitle>
								<DialogDescription>{t("subtitle")}</DialogDescription>
							</DialogHeader>

							<form onSubmit={handleSubmit} className="space-y-5">
								<div className="space-y-2">
									<label
										htmlFor="feedback-name"
										className="text-sm font-medium text-foreground"
									>
										{t("nameLabel")}
									</label>
									<Input
										id="feedback-name"
										autoComplete="name"
										value={name}
										onChange={(e) => setName(e.target.value)}
										placeholder={t("namePlaceholder")}
										disabled={submitting}
										required
									/>
								</div>

								<div className="space-y-2">
									<label
										htmlFor="feedback-email"
										className="text-sm font-medium text-foreground"
									>
										{t("emailLabel")}
									</label>
									<Input
										id="feedback-email"
										type="email"
										autoComplete="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder={t("emailPlaceholder")}
										disabled={submitting}
										required
										aria-invalid={!emailIsValid}
										aria-describedby={
											emailIsValid ? undefined : "feedback-email-error"
										}
									/>
									{!emailIsValid && (
										<p
											id="feedback-email-error"
											className="text-xs text-destructive"
										>
											{t("emailInvalid")}
										</p>
									)}
								</div>

								<fieldset className="space-y-2">
									<legend className="text-sm font-medium text-foreground">
										{t("typeLabel")}
									</legend>
									<div className="flex flex-wrap gap-x-4 gap-y-2">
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
													disabled={submitting}
													className="h-4 w-4 accent-primary"
												/>
												{t(
													`type${feedbackType.charAt(0).toUpperCase() + feedbackType.slice(1)}`,
												)}
											</label>
										))}
									</div>
								</fieldset>

								<div className="space-y-2">
									<label
										htmlFor="feedback-message"
										className="text-sm font-medium text-foreground"
									>
										{t("messageLabel")}
									</label>
									<Textarea
										id="feedback-message"
										value={message}
										onChange={(e) => setMessage(e.target.value)}
										placeholder={t("messagePlaceholder")}
										disabled={submitting}
										required
										rows={5}
									/>
								</div>

								<Button
									type="submit"
									className="w-full"
									disabled={submitting || !emailIsValid}
								>
									{submitting && (
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									)}
									{submitting ? t("submitting") : t("submit")}
								</Button>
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
