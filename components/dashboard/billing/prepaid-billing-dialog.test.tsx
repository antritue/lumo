import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrepaidPlan } from "@/lib/constants";
import type { BillingOrder, BillingSummary } from "@/lib/sepay/types";
import { renderWithProviders } from "@/test/render";
import { PrepaidBillingDialog } from "./prepaid-billing-dialog";
import { useBillingStore } from "./store";

const mockOrder = (overrides: Partial<BillingOrder> = {}): BillingOrder => ({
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
	...overrides,
});

const yearlyOrder = mockOrder({
	plan: "yearly",
	amountVnd: 1_000_000,
	qrUrl:
		"https://vietqr.app/img?acc=0000000001&bank=VPB&amount=1000000&des=LUMOA1B2C3",
});

const mockStatus = (
	overrides: Partial<BillingSummary> = {},
): BillingSummary => ({
	tier: null,
	isPaid: false,
	roomLimit: 10,
	roomCount: 4,
	paidThrough: null,
	...overrides,
});

type BillingState = ReturnType<typeof useBillingStore.getState>;

const seedLoaded = (overrides: Partial<BillingState> = {}) =>
	useBillingStore.setState({
		status: mockStatus(),
		pendingOrder: mockOrder(),
		billingStatus: "loaded",
		...overrides,
	});

const renderDialog = (onOpenChange = vi.fn()) =>
	renderWithProviders(
		<PrepaidBillingDialog open={true} onOpenChange={onOpenChange} />,
	);

const mockCheckoutFor = (
	resolveOrder: (plan: PrepaidPlan) => BillingOrder | Promise<BillingOrder>,
) =>
	vi.fn(async (plan: PrepaidPlan) => {
		const nextOrder = await resolveOrder(plan);
		useBillingStore.setState({ pendingOrder: nextOrder });
		return nextOrder;
	});

describe("PrepaidBillingDialog", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	beforeEach(() => {
		vi.clearAllMocks();
		useBillingStore.setState({
			status: null,
			pendingOrder: null,
			billingStatus: "idle",
			paymentConfirmation: null,
			startCheckout: vi.fn(),
			cancelPendingOrder: vi.fn(),
			fetchStatus: vi.fn().mockResolvedValue(undefined),
			refreshStatus: vi.fn().mockResolvedValue(undefined),
		});
	});

	describe("Opening straight to the QR", () => {
		it("starts the quarterly plan automatically when there is no order", async () => {
			const startCheckout = mockCheckoutFor(() => mockOrder());
			seedLoaded({ pendingOrder: null, startCheckout });

			renderDialog();

			expect(
				await screen.findByRole("img", { name: /vietqr code for this order/i }),
			).toHaveAttribute("src", mockOrder().qrUrl);
			expect(startCheckout).toHaveBeenCalledWith("quarterly");
			expect(screen.getByRole("button", { name: /3 months/i })).toHaveAttribute(
				"aria-pressed",
				"true",
			);
		});

		it("shows the preparing state until the first order arrives", async () => {
			let resolveCheckout!: (order: BillingOrder) => void;
			const pending = new Promise<BillingOrder>((resolve) => {
				resolveCheckout = resolve;
			});
			seedLoaded({
				pendingOrder: null,
				startCheckout: mockCheckoutFor(() => pending),
			});

			renderDialog();

			expect(
				await screen.findByText("Preparing your QR..."),
			).toBeInTheDocument();
			for (const button of screen.getAllByRole("button", { name: /months/i })) {
				expect(button).toBeDisabled();
			}

			await act(async () => {
				resolveCheckout(mockOrder());
			});
			expect(await screen.findByText("LUMOA1B2C3")).toBeInTheDocument();
		});

		it("resumes an existing pending order without starting a new checkout", async () => {
			const order = mockOrder();
			const startCheckout = vi.fn();
			seedLoaded({ pendingOrder: order, startCheckout });

			renderDialog();

			expect(
				await screen.findByRole("img", { name: /vietqr code for this order/i }),
			).toHaveAttribute("src", order.qrUrl);
			expect(startCheckout).not.toHaveBeenCalled();
		});

		it("fetches status first when the open dialog has no cached status", async () => {
			const startCheckout = vi.fn();
			const fetchStatus = vi.fn(async () => {
				useBillingStore.setState({
					status: mockStatus(),
					pendingOrder: yearlyOrder,
					billingStatus: "loaded",
				});
			});
			seedLoaded({
				status: null,
				pendingOrder: null,
				billingStatus: "idle",
				startCheckout,
				fetchStatus,
			});

			renderDialog();

			expect(
				await screen.findByRole("img", { name: /vietqr code for this order/i }),
			).toHaveAttribute("src", yearlyOrder.qrUrl);
			expect(fetchStatus).toHaveBeenCalledWith();
			expect(startCheckout).not.toHaveBeenCalled();
		});
	});

	describe("Switching plans and cancelling", () => {
		it("shows loading while switching plans, then updates in place", async () => {
			const user = userEvent.setup();
			let resolveCheckout!: (order: BillingOrder) => void;
			const pending = new Promise<BillingOrder>((resolve) => {
				resolveCheckout = resolve;
			});
			const startCheckout = mockCheckoutFor(() => pending);
			seedLoaded({ startCheckout });

			renderDialog();
			await screen.findByRole("img", { name: /vietqr code for this order/i });

			await user.click(screen.getByRole("button", { name: /12 months/i }));

			expect(startCheckout).toHaveBeenCalledWith("yearly");
			expect(screen.getByText("Updating QR...")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /12 months/i }),
			).toHaveAttribute("aria-pressed", "true");
			expect(screen.getByRole("button", { name: /3 months/i })).toBeDisabled();
			expect(
				screen.getByRole("img", { name: /vietqr code for this order/i }),
			).toHaveClass("opacity-25");

			await act(async () => {
				resolveCheckout(yearlyOrder);
			});

			expect(
				await screen.findByRole("img", { name: /vietqr code for this order/i }),
			).toHaveAttribute("src", yearlyOrder.qrUrl);
			expect(screen.queryByText("Updating QR...")).not.toBeInTheDocument();
			expect(screen.getByText("LUMOA1B2C3")).toBeInTheDocument();
		});

		it("cancels the pending order and closes the dialog", async () => {
			const user = userEvent.setup();
			const onOpenChange = vi.fn();
			const cancelPendingOrder = vi.fn().mockResolvedValue(undefined);
			seedLoaded({ cancelPendingOrder });

			renderDialog(onOpenChange);
			await user.click(
				await screen.findByRole("button", { name: /cancel payment/i }),
			);

			expect(cancelPendingOrder).toHaveBeenCalledOnce();
			expect(onOpenChange).toHaveBeenCalledWith(false);
		});

		it("shows an error dialog when cancelling fails and keeps the order", async () => {
			const user = userEvent.setup();
			seedLoaded({
				cancelPendingOrder: vi.fn().mockRejectedValue(new Error("DB down")),
			});

			renderDialog();
			await user.click(
				await screen.findByRole("button", { name: /cancel payment/i }),
			);

			expect(
				await screen.findByRole("heading", { name: "Couldn't cancel payment" }),
			).toBeInTheDocument();
			expect(screen.getByText("LUMOA1B2C3")).toBeInTheDocument();
		});

		it("disables cancelling and plan switching while cancelling", async () => {
			const user = userEvent.setup();
			let resolveCancel!: () => void;
			const pending = new Promise<void>((resolve) => {
				resolveCancel = resolve;
			});
			seedLoaded({ cancelPendingOrder: vi.fn(() => pending) });

			renderDialog();
			await user.click(
				await screen.findByRole("button", { name: /cancel payment/i }),
			);

			expect(
				screen.getByRole("button", { name: /cancel payment/i }),
			).toBeDisabled();
			expect(screen.getByRole("button", { name: /12 months/i })).toBeDisabled();

			await act(async () => {
				resolveCancel();
			});
		});
	});

	describe("Dialog content", () => {
		it("shows the header and update guidance", () => {
			seedLoaded();

			renderDialog();

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("heading", { name: /scan with vietqr/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByText(
					/^This screen updates automatically when your payment arrives$/,
				),
			).toBeInTheDocument();
			expect(
				within(dialog).queryByText(/Scan the code or transfer below/),
			).not.toBeInTheDocument();
		});
	});

	describe("Payment confirmation", () => {
		const paidStatus = mockStatus({
			tier: "yearly",
			isPaid: true,
			roomLimit: null,
			paidThrough: "2027-06-30T16:59:59.000Z",
		});

		it("closes without starting checkout when a confirmation already exists", async () => {
			const startCheckout = vi.fn();
			const onOpenChange = vi.fn();
			seedLoaded({
				status: paidStatus,
				pendingOrder: null,
				paymentConfirmation: { paidThrough: paidStatus.paidThrough },
				startCheckout,
			});

			renderDialog(onOpenChange);

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			expect(startCheckout).not.toHaveBeenCalled();
			await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
		});

		it("hides checkout and closes when payment becomes confirmed", async () => {
			const onOpenChange = vi.fn();
			seedLoaded();

			renderDialog(onOpenChange);
			await screen.findByRole("img", { name: /vietqr code for this order/i });

			act(() => {
				useBillingStore.setState({
					status: paidStatus,
					pendingOrder: null,
					billingStatus: "loaded",
					paymentConfirmation: { paidThrough: paidStatus.paidThrough },
				});
			});

			await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			expect(useBillingStore.getState().paymentConfirmation).not.toBeNull();
		});
	});

	describe("States and errors", () => {
		it("shows an error dialog when payment cannot start", async () => {
			seedLoaded({
				pendingOrder: null,
				startCheckout: vi.fn().mockRejectedValue(new Error("SePay down")),
			});

			renderDialog();

			expect(
				await screen.findByRole("heading", { name: "Couldn't start payment" }),
			).toBeInTheDocument();
			expect(
				screen.queryByText("Preparing your QR..."),
			).not.toBeInTheDocument();
		});
	});
});
