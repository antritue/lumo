import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "./dialog";

function TestDialog({
	onOpenAutoFocus,
}: {
	onOpenAutoFocus?: (event: Event) => void;
}) {
	return (
		<Dialog open onOpenChange={vi.fn()}>
			<DialogContent onOpenAutoFocus={onOpenAutoFocus}>
				<DialogHeader>
					<DialogTitle>Test dialog</DialogTitle>
				</DialogHeader>
				<DialogDescription>Test description</DialogDescription>
				<input aria-label="Name" />
			</DialogContent>
		</Dialog>
	);
}

describe("DialogContent", () => {
	it("focuses the dialog container on open", async () => {
		renderWithProviders(<TestDialog />);

		const dialog = await screen.findByRole("dialog");
		await waitFor(() => expect(dialog).toHaveFocus());
	});

	it("respects a consumer's preventDefault on open auto-focus", async () => {
		const onOpenAutoFocus = vi.fn((event: Event) => {
			event.preventDefault();
		});
		renderWithProviders(<TestDialog onOpenAutoFocus={onOpenAutoFocus} />);

		const dialog = await screen.findByRole("dialog");
		await waitFor(() => expect(onOpenAutoFocus).toHaveBeenCalled());
		expect(dialog).not.toHaveFocus();
	});

	it("labels the top-right close button distinctly from a Close action", async () => {
		renderWithProviders(<TestDialog />);

		expect(
			await screen.findByRole("button", { name: "Close dialog" }),
		).toBeInTheDocument();
	});
});
