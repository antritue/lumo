"use client";

import { useCallback, useEffect, useState } from "react";

interface DialogSubmissionOptions {
	onClose?: () => void;
}

interface ExecuteOptions {
	onError?: (error: unknown) => void;
	closeOnSuccess?: boolean;
}

export function useDialogSubmission(
	open: boolean,
	onOpenChange: (open: boolean) => void,
	{ onClose }: DialogSubmissionOptions = {},
) {
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		if (!open) {
			setIsSubmitting(false);
		}
	}, [open]);

	const handleOpenChange = useCallback(
		(nextOpen: boolean) => {
			if (!nextOpen) {
				if (isSubmitting) return;
				onClose?.();
			}
			onOpenChange(nextOpen);
		},
		[isSubmitting, onClose, onOpenChange],
	);

	const execute = useCallback(
		async (
			task: () => Promise<void>,
			{ onError, closeOnSuccess = true }: ExecuteOptions = {},
		) => {
			if (isSubmitting) return;

			setIsSubmitting(true);
			try {
				await task();
				if (closeOnSuccess) {
					onOpenChange(false);
				}
			} catch (error) {
				onError?.(error);
			} finally {
				setIsSubmitting(false);
			}
		},
		[isSubmitting, onOpenChange],
	);

	return { isSubmitting, execute, handleOpenChange };
}
