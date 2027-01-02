import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePropertiesStore } from "@/components/dashboard/properties/store";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import { DEMO_ROOM_IDS } from "@/lib/constants";
import { getCurrentPeriod } from "@/lib/utils";
import { renderWithProviders } from "@/test/render";
import { getTourStep, getTourStepIndex, useTourStore } from "./store";
import { TourCard } from "./tour-card";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: mockPush }),
	usePathname: () => "/dashboard/overview",
}));

const mockUseAuth = vi.fn();
vi.mock("@/lib/supabase", () => ({
	supabase: {},
}));
vi.mock("@/components/dashboard/auth/use-auth", () => ({
	useAuth: () => mockUseAuth(),
}));

const guestAuth = {
	user: null,
	loading: false,
	signInWithGoogle: vi.fn(),
	signOut: vi.fn(),
};

describe("TourCard", () => {
	beforeEach(() => {
		mockPush.mockReset();
		guestAuth.signInWithGoogle.mockReset();
		guestAuth.signInWithGoogle.mockResolvedValue(undefined);
		mockUseAuth.mockReturnValue(guestAuth);
		useTourStore.getState().clearStore();
		usePropertiesStore.getState().clearStore();
		useRentPaymentsStore.getState().clearStore();
	});

	it("renders nothing when signed in", () => {
		useTourStore.setState({ status: "active" });
		mockUseAuth.mockReturnValue({
			...guestAuth,
			user: { id: "user-1" },
		});

		const { container } = renderWithProviders(<TourCard />);

		expect(container).toBeEmptyDOMElement();
	});

	it("renders nothing while auth is loading", () => {
		useTourStore.setState({ status: "active" });
		mockUseAuth.mockReturnValue({ ...guestAuth, loading: true });

		const { container } = renderWithProviders(<TourCard />);

		expect(container).toBeEmptyDOMElement();
	});

	it("renders nothing while the tour is dismissed", () => {
		useTourStore.getState().skip();

		const { container } = renderWithProviders(<TourCard />);

		expect(container).toBeEmptyDOMElement();
	});

	it("does not seed or start the tour on mount", () => {
		renderWithProviders(<TourCard />);

		expect(useTourStore.getState().status).toBe("idle");
		expect(usePropertiesStore.getState().properties).toHaveLength(0);
	});

	it("skips the tour", async () => {
		const user = userEvent.setup();
		useTourStore.setState({ status: "active" });

		renderWithProviders(<TourCard />);
		await user.click(screen.getByRole("button", { name: /skip tour/i }));

		expect(useTourStore.getState().status).toBe("dismissed");
	});

	it("labels the first step as part of the first section", () => {
		useTourStore.setState({ status: "active" });

		renderWithProviders(<TourCard />);

		expect(screen.getByText("Section 1 of 5")).toBeInTheDocument();
		expect(
			screen.getByRole("region", { name: "Section 1 of 5, step 1 of 3" }),
		).toBeInTheDocument();
	});

	it("shows step progress without changing the section", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overviewStatus"),
		});

		renderWithProviders(<TourCard />);

		expect(
			screen.getByRole("region", { name: "Section 1 of 5, step 2 of 3" }),
		).toBeInTheDocument();
		expect(screen.getByText("Section 1 of 5")).toBeInTheDocument();
	});

	it("moves to the next section on the properties page", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("propertyTabs"),
		});

		renderWithProviders(<TourCard />);

		expect(
			screen.getByRole("region", { name: "Section 2 of 5, step 1 of 3" }),
		).toBeInTheDocument();
	});

	it("advances a step and navigates to the step path", async () => {
		const user = userEvent.setup();
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overviewNav"),
		});

		renderWithProviders(<TourCard />);
		await user.click(screen.getByRole("button", { name: /^next$/i }));

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("propertyTabs"),
		);
		expect(mockPush).toHaveBeenCalledWith(
			getTourStep(getTourStepIndex("propertyTabs")).path,
		);
	});

	it("keeps the card docked at the bottom on the payment step", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("payment"),
		});

		renderWithProviders(<TourCard />);

		const card = screen.getByRole("region", { name: /section 4 of 5/i });
		expect(card).toHaveClass("bottom-20");
		expect(card).toHaveClass("z-[60]");
		expect(card).toHaveClass("pointer-events-auto");
		expect(card).toHaveAttribute("data-tour-card");
	});

	it("hides the back action on the first step", () => {
		useTourStore.setState({ status: "active" });

		renderWithProviders(<TourCard />);

		expect(
			screen.queryByRole("button", { name: /^back$/i }),
		).not.toBeInTheDocument();
	});

	it("goes back a step and navigates to the previous path", async () => {
		const user = userEvent.setup();
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("room"),
		});

		renderWithProviders(<TourCard />);
		await user.click(screen.getByRole("button", { name: /^back$/i }));

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("propertyRoom"),
		);
		expect(mockPush).toHaveBeenCalledWith(
			getTourStep(getTourStepIndex("propertyRoom")).path,
		);
	});

	it("shows the saved message on the final step when Room 103 has a payment this month", () => {
		const period = getCurrentPeriod();
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("done"),
		});

		renderWithProviders(<TourCard />);
		act(() => {
			useRentPaymentsStore.setState({
				rentPayments: [
					{
						id: "payment-1",
						roomId: DEMO_ROOM_IDS.room103,
						period,
						rentAmount: 1_500_000,
						status: "pending",
						payerTenantId: null,
						payerName: null,
					},
				],
			});
		});

		expect(
			screen.getByText(/room 103 now has this month's payment/i),
		).toBeInTheDocument();
	});

	it("shows the upcoming message on the final step when Room 103 has no payment", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("done"),
		});

		renderWithProviders(<TourCard />);

		expect(
			screen.getByText(/when you add a payment for room 103/i),
		).toBeInTheDocument();
	});

	it("shows the sign in action on the final step", async () => {
		const user = userEvent.setup();
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("done"),
		});

		renderWithProviders(<TourCard />);
		await user.click(screen.getByRole("button", { name: /^sign in$/i }));

		expect(guestAuth.signInWithGoogle).toHaveBeenCalledTimes(1);
	});

	it("shows an error dialog when sign-in fails", async () => {
		const user = userEvent.setup();
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		guestAuth.signInWithGoogle.mockRejectedValue(new Error("auth failed"));
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("done"),
		});

		renderWithProviders(<TourCard />);
		await user.click(screen.getByRole("button", { name: /^sign in$/i }));

		expect(
			screen.getByRole("heading", { name: /auth failed/i }),
		).toBeInTheDocument();
		consoleSpy.mockRestore();
	});
});
