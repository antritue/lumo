import type { User } from "@supabase/supabase-js";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePropertiesStore } from "@/components/dashboard/properties/store";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { renderWithProviders } from "@/test/render";
import { AuthReminderBanner } from "./auth-reminder-banner";
import { useAuthStore } from "./store";

describe("AuthReminderBanner", () => {
	beforeEach(() => {
		useAuthStore.setState({
			user: null,
			loading: false,
			isAuthBannerDismissed: false,
		});
		useTourStore.getState().clearStore();
		usePropertiesStore.getState().clearStore();
	});

	it("renders when user is not authenticated and not dismissed", () => {
		renderWithProviders(<AuthReminderBanner />);

		expect(
			screen.getByRole("heading", { name: /you're not signed in/i }),
		).toBeInTheDocument();
		expect(screen.getByText(/mock data/i)).toBeInTheDocument();
	});

	it("does not render when user is authenticated", () => {
		useAuthStore.setState({ user: { id: "123" } as unknown as User });

		renderWithProviders(<AuthReminderBanner />);

		expect(
			screen.queryByRole("heading", { name: /you’re not signed in/i }),
		).not.toBeInTheDocument();
	});

	it("does not render when dismissed", () => {
		useAuthStore.setState({ isAuthBannerDismissed: true });

		renderWithProviders(<AuthReminderBanner />);

		expect(
			screen.queryByRole("heading", { name: /you’re not signed in/i }),
		).not.toBeInTheDocument();
	});

	it("does not render while loading", () => {
		useAuthStore.setState({ loading: true });

		renderWithProviders(<AuthReminderBanner />);

		expect(
			screen.queryByRole("heading", { name: /you’re not signed in/i }),
		).not.toBeInTheDocument();
	});

	it("calls dismissAuthBanner when close button is clicked", async () => {
		const user = userEvent.setup();
		const dismissSpy = vi.fn();
		useAuthStore.setState({ dismissAuthBanner: dismissSpy });

		renderWithProviders(<AuthReminderBanner />);

		const closeButton = screen.getByRole("button", { name: /dismiss/i });
		await user.click(closeButton);

		expect(dismissSpy).toHaveBeenCalledTimes(1);
	});

	it("restarts the tour with fresh demo data when take the tour is clicked", async () => {
		const user = userEvent.setup();
		useTourStore.setState({
			status: "dismissed",
			stepIndex: getTourStepIndex("room"),
		});
		usePropertiesStore.setState({
			properties: [{ id: "extra", userId: "", name: "Extra" }],
			propertiesStatus: "loaded",
		});

		renderWithProviders(<AuthReminderBanner />);
		await user.click(screen.getByRole("button", { name: /take the tour/i }));

		expect(useTourStore.getState().status).toBe("active");
		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overview"),
		);
		expect(usePropertiesStore.getState().properties).toHaveLength(2);
	});

	it("hides the tour button while the tour is active", () => {
		useTourStore.setState({ status: "active" });

		renderWithProviders(<AuthReminderBanner />);

		expect(
			screen.queryByRole("button", { name: /take the tour/i }),
		).not.toBeInTheDocument();
	});
});
