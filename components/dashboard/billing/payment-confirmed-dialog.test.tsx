import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { PaymentConfirmedDialog } from "./payment-confirmed-dialog";

describe("PaymentConfirmedDialog", () => {
	it("shows the new paid-through date when confirmation includes it", () => {
		renderWithProviders(
			<PaymentConfirmedDialog
				open={true}
				onOpenChange={vi.fn()}
				paidThrough="2027-06-30T16:59:59.000Z"
			/>,
		);

		const dialog = screen.getByRole("dialog");
		expect(
			within(dialog).getByRole("heading", { name: "Payment confirmed" }),
		).toBeInTheDocument();
		expect(
			within(dialog).getByText(/Plus access is active through/i),
		).toBeInTheDocument();
		expect(within(dialog).getByText(/June 30, 2027/)).toBeInTheDocument();
	});

	it("shows the confirmation without a date when paid-through is missing", () => {
		renderWithProviders(
			<PaymentConfirmedDialog
				open={true}
				onOpenChange={vi.fn()}
				paidThrough={null}
			/>,
		);

		const dialog = screen.getByRole("dialog");
		expect(
			within(dialog).getByText(/Your Plus access is active/i),
		).toBeInTheDocument();
		expect(
			within(dialog).queryByText(/active through/i),
		).not.toBeInTheDocument();
	});

	it("closes from the close button", async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		renderWithProviders(
			<PaymentConfirmedDialog
				open={true}
				onOpenChange={onOpenChange}
				paidThrough={null}
			/>,
		);

		const dialog = screen.getByRole("dialog");
		const closeButtons = within(dialog).getAllByRole("button", {
			name: /^close$/i,
		});
		await user.click(closeButtons[closeButtons.length - 1]);

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
