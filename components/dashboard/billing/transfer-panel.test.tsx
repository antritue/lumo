import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BillingOrder } from "@/lib/sepay/types";
import { renderWithProviders } from "@/test/render";
import type { CheckoutPhase } from "./prepaid-checkout-view";
import { TransferPanel } from "./transfer-panel";

const order: BillingOrder = {
	id: "order-1",
	plan: "quarterly",
	amountVnd: 300_000,
	qrUrl: "https://vietqr.app/img?acc=0000000001&bank=VPB&amount=300000",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
};

const readyPhase = (overrides: Partial<BillingOrder> = {}): CheckoutPhase => ({
	type: "ready",
	order: { ...order, ...overrides },
	plan: "quarterly",
});

describe("TransferPanel", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("Display", () => {
		it("shows the plan prompt when empty", () => {
			renderWithProviders(<TransferPanel phase={{ type: "empty" }} />);

			expect(
				screen.getByText("Choose 3 or 12 months to show a QR code"),
			).toBeInTheDocument();
			expect(screen.queryByRole("img")).not.toBeInTheDocument();
			expect(screen.queryByRole("button")).not.toBeInTheDocument();
		});

		it("shows the preparing state without details before an order exists", () => {
			renderWithProviders(
				<TransferPanel phase={{ type: "preparing", plan: "quarterly" }} />,
			);

			const label = screen.getByText("Preparing your QR...");
			expect(label.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
			expect(screen.queryByRole("img")).not.toBeInTheDocument();
			expect(screen.queryByRole("button")).not.toBeInTheDocument();
			expect(
				screen.queryByText("Choose 3 or 12 months to show a QR code."),
			).not.toBeInTheDocument();
		});

		it("shows the QR, transfer fields, and copy actions when ready", () => {
			renderWithProviders(<TransferPanel phase={readyPhase()} />);

			const image = screen.getByRole("img", {
				name: "VietQR code for this order",
			});
			expect(image).toHaveAttribute("src", order.qrUrl);
			expect(image.closest("[aria-busy]")).toHaveAttribute(
				"aria-busy",
				"false",
			);
			expect(screen.getByText(/300\.000₫/)).toBeInTheDocument();
			for (const value of ["LUMOA1B2C3", "VPB", "0000000001", "Preview"]) {
				expect(screen.getByText(value)).toBeInTheDocument();
			}
			expect(
				screen.getByRole("button", { name: "Copy Amount" }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "Copy Transfer memo" }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "Copy Account number" }),
			).toBeInTheDocument();
			expect(screen.getAllByRole("button")).toHaveLength(3);
		});

		it("omits the account holder row when none is set", () => {
			renderWithProviders(
				<TransferPanel phase={readyPhase({ accountHolder: null })} />,
			);

			expect(screen.queryByText("Account holder")).not.toBeInTheDocument();
		});

		it("keeps the QR visible and disables copy actions while updating", () => {
			renderWithProviders(
				<TransferPanel phase={{ type: "updating", order, plan: "yearly" }} />,
			);

			const image = screen.getByRole("img", {
				name: "VietQR code for this order",
			});
			expect(image).toHaveClass("opacity-25");
			expect(image.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");
			expect(screen.getByText("Updating QR...")).toBeInTheDocument();
			for (const button of screen.getAllByRole("button")) {
				expect(button).toBeDisabled();
			}
		});

		it("keeps the QR and details visible while cancelling", () => {
			renderWithProviders(
				<TransferPanel
					phase={{ type: "cancelling", order, plan: "quarterly" }}
				/>,
			);

			const image = screen.getByRole("img", {
				name: "VietQR code for this order",
			});
			expect(image).toHaveAttribute("src", order.qrUrl);
			expect(image.closest("[aria-busy]")).toHaveAttribute(
				"aria-busy",
				"false",
			);
			expect(screen.getByText("LUMOA1B2C3")).toBeInTheDocument();
			expect(screen.queryByText("Updating QR...")).not.toBeInTheDocument();
			for (const button of screen.getAllByRole("button")) {
				expect(button).toBeEnabled();
			}
		});
	});

	describe("Interactions", () => {
		it("replaces the copy button with status feedback after copying", async () => {
			const user = userEvent.setup();
			const writeText = vi
				.spyOn(navigator.clipboard, "writeText")
				.mockResolvedValue(undefined);
			renderWithProviders(<TransferPanel phase={readyPhase()} />);

			const button = screen.getByRole("button", {
				name: "Copy Transfer memo",
			});
			await user.click(button);

			expect(writeText).toHaveBeenCalledWith("LUMOA1B2C3");
			const status = await screen.findByText("Copied");
			expect(status).toHaveAttribute("role", "status");
			expect(status.closest("button")).toBeNull();
			expect(
				screen.queryByRole("button", { name: "Copy Transfer memo" }),
			).not.toBeInTheDocument();
		});
	});
});
