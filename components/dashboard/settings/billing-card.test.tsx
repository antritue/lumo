import type { User } from "@supabase/supabase-js";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingOrder, BillingSummary } from "@/lib/sepay/types";
import { renderWithProviders } from "@/test/render";
import { useAuthStore } from "../auth/store";
import { useBillingStore } from "../billing/store";
import { SettingsBillingCard } from "./billing-card";

const mockUseAuth = vi.fn();
vi.mock("@/lib/supabase", () => ({
	supabase: {},
}));
vi.mock("@/components/dashboard/auth/use-auth", () => ({
	useAuth: () => mockUseAuth(),
}));

const mockOrder: BillingOrder = {
	id: "order-1",
	plan: "quarterly",
	amountVnd: 300_000,
	qrUrl:
		"https://vietqr.app/img?acc=0000000001&bank=VPB&amount=300000&des=LUMOA1B2C3",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
};

const mockStatus = (
	overrides: Partial<BillingSummary> = {},
): BillingSummary => ({
	tier: null,
	isPaid: false,
	roomLimit: 10,
	roomCount: 3,
	paidThrough: null,
	...overrides,
});

describe("SettingsBillingCard", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		useAuthStore.setState({ user: { id: "user-1" } as User, loading: false });
		mockUseAuth.mockReturnValue({ signInWithGoogle: vi.fn() });
		useBillingStore.setState({
			status: null,
			pendingOrder: null,
			billingStatus: "idle",
			paymentConfirmation: null,
			fetchStatus: vi.fn(),
			refreshStatus: vi.fn(),
			startCheckout: vi.fn(),
		});
	});

	describe("Fetch on mount", () => {
		it("fetches billing status on mount when signed in", () => {
			const fetchStatus = vi.fn();
			useBillingStore.setState({ fetchStatus });

			renderWithProviders(<SettingsBillingCard />);

			expect(fetchStatus).toHaveBeenCalledTimes(1);
		});

		it("does not fetch billing status while unauthenticated", () => {
			useAuthStore.setState({ user: null });
			const fetchStatus = vi.fn();
			useBillingStore.setState({ fetchStatus });

			renderWithProviders(<SettingsBillingCard />);

			expect(fetchStatus).not.toHaveBeenCalled();
		});
	});

	describe("Display", () => {
		it("shows the Free plan with room usage", () => {
			useBillingStore.setState({
				status: mockStatus(),
				billingStatus: "loaded",
			});

			renderWithProviders(<SettingsBillingCard />);

			expect(screen.getByText("Free")).toBeInTheDocument();
			expect(screen.getByText("3 of 10 rooms")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /^upgrade$/i }),
			).toBeInTheDocument();
		});

		it("shows active Plus with its paid-through date and a renewal action", () => {
			useBillingStore.setState({
				status: mockStatus({
					tier: "yearly",
					isPaid: true,
					roomLimit: null,
					roomCount: 12,
					paidThrough: "2027-06-30T16:59:59.000Z",
				}),
				billingStatus: "loaded",
			});

			renderWithProviders(<SettingsBillingCard />);

			expect(screen.getByText("Plus")).toBeInTheDocument();
			expect(screen.getByText(/Plus active through/)).toBeInTheDocument();
			expect(screen.getByText("12 rooms, with no limit")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /^renew$/i }),
			).toBeInTheDocument();
		});

		it("shows a pending order with a resume action", () => {
			useBillingStore.setState({
				status: mockStatus(),
				pendingOrder: mockOrder,
				billingStatus: "loaded",
			});

			renderWithProviders(<SettingsBillingCard />);

			expect(
				screen.getByText(/You have an order to pay: 300\.000₫/),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /resume payment/i }),
			).toBeInTheDocument();
		});

		it("shows a loading skeleton while status is loading", () => {
			useBillingStore.setState({ billingStatus: "loading" });

			const { container } = renderWithProviders(<SettingsBillingCard />);

			expect(container.querySelector(".animate-shimmer")).toBeInTheDocument();
		});

		it("shows a loading skeleton while auth is still loading", () => {
			useAuthStore.setState({ user: null, loading: true });

			const { container } = renderWithProviders(<SettingsBillingCard />);

			expect(container.querySelector(".animate-shimmer")).toBeInTheDocument();
		});

		it("shows a sign-in prompt and button for a signed-out user", () => {
			useAuthStore.setState({ user: null, loading: false });
			useBillingStore.setState({
				status: null,
				billingStatus: "idle",
			});

			renderWithProviders(<SettingsBillingCard />);

			expect(screen.getByText("Free")).toBeInTheDocument();
			expect(
				screen.getByText("Sign in to track your rooms"),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /sign in/i }),
			).toBeInTheDocument();
		});
	});

	describe("Interactions", () => {
		it("starts Google sign-in for a signed-out user", async () => {
			const user = userEvent.setup();
			const signInWithGoogle = vi.fn().mockResolvedValue(undefined);
			useAuthStore.setState({ user: null, loading: false });
			mockUseAuth.mockReturnValue({ signInWithGoogle });

			renderWithProviders(<SettingsBillingCard />);

			await user.click(screen.getByRole("button", { name: /sign in/i }));

			expect(signInWithGoogle).toHaveBeenCalledOnce();
		});

		it("shows an error dialog when Google sign-in fails", async () => {
			const user = userEvent.setup();
			const consoleSpy = vi
				.spyOn(console, "error")
				.mockImplementation(() => {});
			useAuthStore.setState({ user: null, loading: false });
			mockUseAuth.mockReturnValue({
				signInWithGoogle: vi.fn().mockRejectedValue(new Error("auth failed")),
			});

			renderWithProviders(<SettingsBillingCard />);

			await user.click(screen.getByRole("button", { name: /sign in/i }));

			expect(
				screen.getByRole("heading", { name: /auth failed/i }),
			).toBeInTheDocument();
			consoleSpy.mockRestore();
		});

		it("opens directly on the QR screen from Upgrade", async () => {
			const user = userEvent.setup();
			const startCheckout = vi.fn(async () => {
				useBillingStore.setState({ pendingOrder: mockOrder });
				return mockOrder;
			});
			useBillingStore.setState({
				status: mockStatus(),
				billingStatus: "loaded",
				startCheckout,
			});

			renderWithProviders(<SettingsBillingCard />);
			await user.click(screen.getByRole("button", { name: /^upgrade$/i }));

			expect(
				screen.getByRole("heading", { name: /scan with vietqr/i }),
			).toBeInTheDocument();
			expect(
				await screen.findByRole("img", {
					name: /vietqr code for this order/i,
				}),
			).toHaveAttribute("src", mockOrder.qrUrl);
			expect(
				screen.getByRole("button", { name: /3 months/i }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /12 months/i }),
			).toBeInTheDocument();
		});

		it("opens the existing order QR from Resume payment", async () => {
			const user = userEvent.setup();
			useBillingStore.setState({
				status: mockStatus(),
				pendingOrder: mockOrder,
				billingStatus: "loaded",
			});

			renderWithProviders(<SettingsBillingCard />);
			await user.click(screen.getByRole("button", { name: /resume payment/i }));

			expect(
				await screen.findByRole("img", {
					name: /vietqr code for this order/i,
				}),
			).toBeInTheDocument();
		});

		it("closes the prepaid dialog when payment is confirmed", async () => {
			const user = userEvent.setup();
			const refreshStatus = vi.fn();
			useBillingStore.setState({
				status: mockStatus(),
				pendingOrder: mockOrder,
				billingStatus: "loaded",
				refreshStatus,
			});

			renderWithProviders(<SettingsBillingCard />);
			await user.click(screen.getByRole("button", { name: /resume payment/i }));
			await screen.findByRole("heading", { name: /scan with vietqr/i });

			act(() => {
				useBillingStore.setState({
					status: mockStatus({
						tier: "yearly",
						isPaid: true,
						roomLimit: null,
						paidThrough: "2027-06-30T16:59:59.000Z",
					}),
					pendingOrder: null,
					billingStatus: "loaded",
					paymentConfirmation: { paidThrough: "2027-06-30T16:59:59.000Z" },
				});
			});

			await waitFor(() =>
				expect(
					screen.queryByRole("heading", { name: /scan with vietqr/i }),
				).not.toBeInTheDocument(),
			);
			expect(refreshStatus).toHaveBeenCalled();
			expect(useBillingStore.getState().paymentConfirmation).not.toBeNull();
		});
	});
});
