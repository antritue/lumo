import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test/render";
import { PrepaidFaq, PrepaidPricing } from "./prepaid-pricing";

describe("PrepaidPricing", () => {
	describe("Display", () => {
		it("shows Free beside Plus with both prepaid terms and the yearly saving", () => {
			renderWithProviders(<PrepaidPricing />);

			expect(screen.getByRole("heading", { name: "Free" })).toBeInTheDocument();
			expect(screen.getByRole("heading", { name: "Plus" })).toBeInTheDocument();
			expect(screen.getByText("Up to 10 rooms")).toBeInTheDocument();
			expect(
				screen.getByText(/unlimited rooms and properties/i),
			).toBeInTheDocument();
			expect(screen.getByText(/without signing up/i)).toBeInTheDocument();
			expect(screen.getByText("Everything in Free")).toBeInTheDocument();
			expect(
				screen.getByText(/all future advanced features included/i),
			).toBeInTheDocument();
			expect(
				screen.getByRole("link", { name: "Choose 3 months" }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("link", { name: "Choose 12 months" }),
			).toBeInTheDocument();
			expect(screen.getByText("₫300,000")).toBeInTheDocument();
			expect(screen.getByText(/100,000\/mo/)).toBeInTheDocument();
			expect(screen.getByText("₫1,000,000")).toBeInTheDocument();
			expect(screen.getByText(/Save ₫200,000/)).toBeInTheDocument();
			expect(screen.getByText(/83,333\/mo/)).toBeInTheDocument();
			expect(screen.getByText(/No automatic renewal/)).toBeInTheDocument();
		});
	});

	describe("Links", () => {
		it("starts free on the dashboard", () => {
			renderWithProviders(<PrepaidPricing />);

			expect(screen.getByRole("link", { name: /start free/i })).toHaveAttribute(
				"href",
				"/dashboard",
			);
		});

		it("links each prepaid term to settings with the plan selected", () => {
			renderWithProviders(<PrepaidPricing />);

			expect(
				screen.getByRole("link", { name: /choose 12 months/i }),
			).toHaveAttribute("href", "/dashboard/settings?plan=yearly");
			expect(
				screen.getByRole("link", { name: /choose 3 months/i }),
			).toHaveAttribute("href", "/dashboard/settings?plan=quarterly");
		});
	});
});

describe("PrepaidFaq", () => {
	describe("Interactions", () => {
		it("shows the payment questions and reveals an answer", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PrepaidFaq />);

			const question = screen.getByRole("button", {
				name: /how do i pay for plus/i,
			});
			expect(question).toHaveAttribute("aria-expanded", "false");

			await user.click(question);

			expect(question).toHaveAttribute("aria-expanded", "true");
			expect(
				screen.getByText(/Keep the memo exactly as shown/),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /what happens when my plus ends/i }),
			).toBeInTheDocument();
		});
	});
});
