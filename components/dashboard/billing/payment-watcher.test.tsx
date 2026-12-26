import type { User } from "@supabase/supabase-js";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingOrder } from "@/lib/sepay/types";
import { renderWithProviders } from "@/test/render";
import { useAuthStore } from "../auth/store";
import { PaymentWatcher } from "./payment-watcher";
import { useBillingStore } from "./store";

const mockSubscribeToOrderUpdates = vi.fn();
vi.mock("@/lib/sepay/realtime", () => ({
	subscribeToOrderUpdates: (...args: unknown[]) =>
		mockSubscribeToOrderUpdates(...args),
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

describe("PaymentWatcher", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockSubscribeToOrderUpdates.mockReturnValue(vi.fn());
		useAuthStore.setState({ user: { id: "user-1" } as User });
		useBillingStore.setState({
			pendingOrder: null,
			paymentConfirmation: null,
			refreshStatus: vi.fn().mockResolvedValue(undefined),
		});
	});

	it("subscribes to the pending order and refreshes when it changes", () => {
		const refreshStatus = vi.fn().mockResolvedValue(undefined);
		useBillingStore.setState({ pendingOrder: mockOrder, refreshStatus });

		renderWithProviders(<PaymentWatcher />);

		expect(mockSubscribeToOrderUpdates).toHaveBeenCalledWith(
			mockOrder.id,
			expect.any(Function),
		);
		const onChange = mockSubscribeToOrderUpdates.mock.calls[0][1];
		act(() => {
			onChange();
		});

		expect(refreshStatus).toHaveBeenCalledOnce();
	});

	it("does not subscribe when there is no pending order", () => {
		renderWithProviders(<PaymentWatcher />);

		expect(mockSubscribeToOrderUpdates).not.toHaveBeenCalled();
	});

	it("does not subscribe when signed out", () => {
		useAuthStore.setState({ user: null });
		useBillingStore.setState({ pendingOrder: mockOrder });

		renderWithProviders(<PaymentWatcher />);

		expect(mockSubscribeToOrderUpdates).not.toHaveBeenCalled();
	});

	it("does not show a dialog without a confirmation", () => {
		renderWithProviders(<PaymentWatcher />);

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("shows the confirmation dialog when the store reports a confirmed payment", async () => {
		useBillingStore.setState({
			paymentConfirmation: { paidThrough: "2027-06-30T16:59:59.000Z" },
		});

		renderWithProviders(<PaymentWatcher />);

		const dialog = await screen.findByRole("dialog");
		expect(
			within(dialog).getByRole("heading", { name: "Payment confirmed" }),
		).toBeInTheDocument();
		expect(within(dialog).getByText(/June 30, 2027/)).toBeInTheDocument();
	});

	it("acknowledges the confirmation when closed", async () => {
		const user = userEvent.setup();
		useBillingStore.setState({
			paymentConfirmation: { paidThrough: "2027-06-30T16:59:59.000Z" },
		});

		renderWithProviders(<PaymentWatcher />);

		const dialog = await screen.findByRole("dialog");
		const closeButtons = within(dialog).getAllByRole("button", {
			name: /^close$/i,
		});
		await user.click(closeButtons[closeButtons.length - 1]);

		expect(useBillingStore.getState().paymentConfirmation).toBeNull();
		expect(
			screen.queryByRole("heading", { name: "Payment confirmed" }),
		).not.toBeInTheDocument();
	});
});
