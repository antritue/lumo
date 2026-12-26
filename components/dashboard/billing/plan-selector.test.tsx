import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BillingOrder } from "@/lib/sepay/types";
import { renderWithProviders } from "@/test/render";
import { PlanSelector } from "./plan-selector";
import type { CheckoutPhase } from "./prepaid-checkout-view";

const order: BillingOrder = {
	id: "order-1",
	plan: "quarterly",
	amountVnd: 300_000,
	qrUrl: "https://vietqr.app/img?acc=0000000001&bank=VPB",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
};

describe("PlanSelector", () => {
	it("shows both terms with the order plan selected and disabled", () => {
		const phase: CheckoutPhase = { type: "ready", order, plan: "quarterly" };
		renderWithProviders(<PlanSelector phase={phase} onChoose={vi.fn()} />);

		const quarterly = screen.getByRole("button", { name: /3 months/i });
		const yearly = screen.getByRole("button", { name: /12 months/i });
		expect(quarterly).toBeDisabled();
		expect(quarterly).toHaveAttribute("aria-pressed", "true");
		expect(yearly).toBeEnabled();
		expect(yearly).toHaveAttribute("aria-pressed", "false");
		expect(
			screen.queryByRole("button", { name: /lifetime/i }),
		).not.toBeInTheDocument();
		expect(screen.getByText(/300\.000₫/)).toBeInTheDocument();
		expect(screen.getByText(/1\.000\.000₫/)).toBeInTheDocument();
		expect(
			screen.getByText(
				/Changing the term replaces the QR, not the memo\. Keep it exact so we can match your payment$/,
			),
		).toBeInTheDocument();
	});

	it("calls onChoose with the clicked plan", async () => {
		const user = userEvent.setup();
		const onChoose = vi.fn();
		const phase: CheckoutPhase = { type: "ready", order, plan: "quarterly" };
		renderWithProviders(<PlanSelector phase={phase} onChoose={onChoose} />);

		await user.click(screen.getByRole("button", { name: /12 months/i }));

		expect(onChoose).toHaveBeenCalledOnce();
		expect(onChoose).toHaveBeenCalledWith("yearly");
	});

	it("disables all options and hides help while preparing", () => {
		const phase: CheckoutPhase = { type: "preparing", plan: "quarterly" };
		renderWithProviders(<PlanSelector phase={phase} onChoose={vi.fn()} />);

		for (const button of screen.getAllByRole("button", { name: /months/i })) {
			expect(button).toBeDisabled();
		}
		expect(screen.getByRole("button", { name: /3 months/i })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expect(
			screen.queryByText(/Changing the term replaces the QR/),
		).not.toBeInTheDocument();
	});

	it("keeps the target plan selected and ignores clicks while updating", async () => {
		const user = userEvent.setup();
		const onChoose = vi.fn();
		const phase: CheckoutPhase = { type: "updating", order, plan: "yearly" };
		renderWithProviders(<PlanSelector phase={phase} onChoose={onChoose} />);

		const quarterly = screen.getByRole("button", { name: /3 months/i });
		const yearly = screen.getByRole("button", { name: /12 months/i });
		expect(quarterly).toBeDisabled();
		expect(yearly).toBeDisabled();
		expect(yearly).toHaveAttribute("aria-pressed", "true");

		await user.click(quarterly);
		expect(onChoose).not.toHaveBeenCalled();
	});
});
