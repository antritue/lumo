import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDialogSubmission } from "./use-dialog-submission";

describe("useDialogSubmission", () => {
	it("closes after a successful submission and resets pending state", async () => {
		const onOpenChange = vi.fn();
		const { result } = renderHook(() =>
			useDialogSubmission(true, onOpenChange),
		);

		await act(async () => {
			await result.current.execute(async () => {});
		});

		expect(onOpenChange).toHaveBeenCalledWith(false);
		expect(result.current.isSubmitting).toBe(false);
	});

	it("keeps the dialog open when closeOnSuccess is false", async () => {
		const onOpenChange = vi.fn();
		const { result } = renderHook(() =>
			useDialogSubmission(true, onOpenChange),
		);

		await act(async () => {
			await result.current.execute(async () => {}, { closeOnSuccess: false });
		});

		expect(onOpenChange).not.toHaveBeenCalled();
		expect(result.current.isSubmitting).toBe(false);
	});

	it("routes failures to onError without closing and resets pending state", async () => {
		const onOpenChange = vi.fn();
		const onError = vi.fn();
		const error = new Error("failed");
		const { result } = renderHook(() =>
			useDialogSubmission(true, onOpenChange),
		);

		await act(async () => {
			await result.current.execute(() => Promise.reject(error), { onError });
		});

		expect(onError).toHaveBeenCalledWith(error);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(result.current.isSubmitting).toBe(false);
	});

	it("blocks closing while a submission is in progress", async () => {
		const onOpenChange = vi.fn();
		const onClose = vi.fn();
		let resolve!: () => void;
		const pending = new Promise<void>((res) => {
			resolve = res;
		});
		const { result } = renderHook(() =>
			useDialogSubmission(true, onOpenChange, { onClose }),
		);

		act(() => {
			void result.current.execute(() => pending);
		});

		expect(result.current.isSubmitting).toBe(true);
		result.current.handleOpenChange(false);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();

		await act(async () => {
			resolve();
			await pending;
		});
	});

	it("calls onClose before closing when not submitting", () => {
		const onOpenChange = vi.fn();
		const onClose = vi.fn();
		const { result } = renderHook(() =>
			useDialogSubmission(true, onOpenChange, { onClose }),
		);

		act(() => {
			result.current.handleOpenChange(false);
		});

		expect(onClose).toHaveBeenCalledTimes(1);
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
