import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { renderWithProviders } from "@/test/render";
import { SettingsFeedbackCard } from "./feedback-card";

describe("SettingsFeedbackCard", () => {
	beforeEach(() => {
		useAuthStore.setState({ user: null, loading: false });
	});

	it("renders the feedback card copy and action", () => {
		renderWithProviders(<SettingsFeedbackCard />);

		expect(screen.getByText("Feedback")).toBeInTheDocument();
		expect(
			screen.getByText(
				"Report a bug, suggest a feature, or share your thoughts",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /send feedback/i }),
		).toBeInTheDocument();
	});

	it("opens the feedback dialog when the button is clicked", async () => {
		const user = userEvent.setup();
		renderWithProviders(<SettingsFeedbackCard />);

		expect(
			screen.queryByRole("heading", { name: "Feedback" }),
		).not.toBeInTheDocument();

		const trigger = screen.getByRole("button", { name: /send feedback/i });
		expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
		await user.click(trigger);

		const dialog = screen.getByRole("dialog");
		expect(
			within(dialog).getByRole("heading", { name: "Feedback" }),
		).toBeInTheDocument();
		expect(
			within(dialog).getByRole("button", { name: /send feedback/i }),
		).toBeInTheDocument();
	});
});
