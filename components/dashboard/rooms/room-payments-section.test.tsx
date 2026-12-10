import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getPaymentStatusBadgeClasses } from "@/components/dashboard/rent-payments/payment-status-badge";
import type { PaymentRecord } from "@/components/dashboard/rent-payments/types";
import { FREE_ROOM_LIMIT } from "@/lib/constants";
import { renderWithProviders } from "@/test/render";
import { RoomPaymentsSection } from "./room-payments-section";

describe("RoomPaymentsSection", () => {
	const mockPayments: PaymentRecord[] = [
		{
			id: "1",
			roomId: "room-1",
			period: "2026-01",
			rentAmount: 1500000,
			status: "pending",
			payerTenantId: null,
			payerName: null,
		},
		{
			id: "2",
			roomId: "room-1",
			period: "2025-12",
			rentAmount: 1500000,
			status: "paid",
			payerTenantId: null,
			payerName: null,
		},
	];

	const defaultProps = {
		onAdd: vi.fn(),
		onEdit: vi.fn(),
		onDelete: vi.fn(),
		onToggleStatus: vi.fn(),
		togglingPaymentId: null as string | null,
	};

	describe("Display", () => {
		it("displays section title and add button", () => {
			renderWithProviders(
				<RoomPaymentsSection payments={mockPayments} {...defaultProps} />,
			);

			expect(
				screen.getByRole("heading", { name: /payment records/i }),
			).toBeInTheDocument();
			expect(screen.getByRole("button", { name: /add/i })).toBeInTheDocument();
		});

		it("displays payment records list", () => {
			renderWithProviders(
				<RoomPaymentsSection payments={mockPayments} {...defaultProps} />,
			);

			expect(screen.getByText("01-2026")).toBeInTheDocument();
			expect(screen.getByText("12-2025")).toBeInTheDocument();
		});
	});

	it("displays error state when isPaymentsFetchFailed is true", () => {
		renderWithProviders(
			<RoomPaymentsSection
				payments={[]}
				{...defaultProps}
				isPaymentsFetchFailed
			/>,
		);

		expect(
			screen.getByRole("heading", { name: /failed to load data/i }),
		).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /add/i }),
		).not.toBeInTheDocument();
	});

	it("calls onRetryPayments when retry button clicked", async () => {
		const user = userEvent.setup();
		const onRetry = vi.fn();

		renderWithProviders(
			<RoomPaymentsSection
				payments={[]}
				{...defaultProps}
				isPaymentsFetchFailed
				onRetryPayments={onRetry}
			/>,
		);

		await user.click(screen.getByRole("button", { name: /try again/i }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	it("names what the lock still allows and what it blocks", () => {
		renderWithProviders(
			<RoomPaymentsSection
				payments={mockPayments}
				{...defaultProps}
				isPaymentLocked
			/>,
		);

		expect(
			screen.getByText(/can still edit a record or mark it paid/i),
		).toBeInTheDocument();
		expect(
			screen.getByText(/can't add one or change its period/i),
		).toBeInTheDocument();
	});

	describe("Interactions", () => {
		it("explains status toggling in the info popover", async () => {
			const user = userEvent.setup();

			renderWithProviders(
				<RoomPaymentsSection payments={mockPayments} {...defaultProps} />,
			);

			await user.click(
				screen.getByRole("button", { name: /status toggle help/i }),
			);

			expect(screen.getByText(/click a status badge/i)).toBeInTheDocument();
			expect(
				screen.queryByText(/saved when the payment is created/i),
			).not.toBeInTheDocument();
		});

		it("renders status words as styled chips in the info popover", async () => {
			const user = userEvent.setup();

			renderWithProviders(
				<RoomPaymentsSection payments={mockPayments} {...defaultProps} />,
			);

			await user.click(
				screen.getByRole("button", { name: /status toggle help/i }),
			);

			const tooltip = within(screen.getByRole("dialog"));
			const pending = tooltip.getByText("Pending");
			const paid = tooltip.getByText("Paid");

			expect(pending.tagName).toBe("SPAN");
			expect(paid.tagName).toBe("SPAN");
			expect(pending.className).toBe(
				getPaymentStatusBadgeClasses("pending", { interactive: false }),
			);
			expect(paid.className).toBe(
				getPaymentStatusBadgeClasses("paid", { interactive: false }),
			);
		});

		it("calls onAdd when add button clicked", async () => {
			const user = userEvent.setup();

			renderWithProviders(
				<RoomPaymentsSection payments={mockPayments} {...defaultProps} />,
			);

			await user.click(screen.getByRole("button", { name: /add/i }));
			expect(defaultProps.onAdd).toHaveBeenCalled();
		});

		it("shows the locked state without an add button", () => {
			renderWithProviders(
				<RoomPaymentsSection
					payments={mockPayments}
					{...defaultProps}
					isPaymentLocked
				/>,
			);

			expect(
				screen.getByText(new RegExp(`first ${FREE_ROOM_LIMIT} rooms`, "i")),
			).toBeInTheDocument();
			expect(
				screen.queryByRole("button", { name: /add payment/i }),
			).not.toBeInTheDocument();
		});

		it("opens the upgrade flow from the locked notice", async () => {
			const user = userEvent.setup();
			const onAdd = vi.fn();

			renderWithProviders(
				<RoomPaymentsSection
					payments={mockPayments}
					{...defaultProps}
					onAdd={onAdd}
					isPaymentLocked
				/>,
			);

			await user.click(screen.getByRole("button", { name: /see plans/i }));
			expect(onAdd).toHaveBeenCalledTimes(1);
		});
	});
});
