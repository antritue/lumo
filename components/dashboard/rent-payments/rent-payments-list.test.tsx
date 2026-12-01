import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { RentPaymentsList } from "./rent-payments-list";
import type { PaymentRecord, ServiceCharge } from "./types";

describe("RentPaymentsList", () => {
	const mockCharges: Record<string, ServiceCharge[]> = {
		"2026-01": [
			{
				serviceId: "svc-1",
				serviceName: "Electricity",
				pricingType: "variable",
				unitLabel: "kWh",
				unitPrice: 0.15,
				flatAmount: null,
				usage: 500,
				total: 75,
			},
		],
	};

	const mockPayments: PaymentRecord[] = [
		{
			id: "1",
			period: "2026-01",
			rentAmount: 5000000,
			roomId: "room-1",
			status: "pending",
			payerTenantId: null,
			payerName: null,
		},
		{
			id: "2",
			period: "2025-12",
			rentAmount: 4500000,
			roomId: "room-1",
			status: "paid",
			payerTenantId: null,
			payerName: null,
		},
	];

	const defaultProps = {
		onToggleStatus: vi.fn(),
		togglingPaymentId: null as string | null,
	};

	describe("Display", () => {
		it("displays empty state", () => {
			renderWithProviders(<RentPaymentsList payments={[]} {...defaultProps} />);

			expect(screen.getByText(/no payment records yet/i)).toBeInTheDocument();
			expect(
				screen.getByText(/add your first rent payment to start tracking/i),
			).toBeInTheDocument();
		});

		it("displays payment records with formatted period, amount and status", () => {
			renderWithProviders(
				<RentPaymentsList payments={mockPayments} {...defaultProps} />,
			);

			expect(screen.getByText("01-2026")).toBeInTheDocument();
			expect(screen.getByText("₫5,000,000")).toBeInTheDocument();
			expect(screen.getByText("Pending")).toBeInTheDocument();
			expect(screen.getByText("12-2025")).toBeInTheDocument();
			expect(screen.getByText("₫4,500,000")).toBeInTheDocument();
			expect(screen.getByText("Paid")).toBeInTheDocument();
		});
		it("shows no action buttons when no handlers provided", () => {
			renderWithProviders(
				<RentPaymentsList payments={mockPayments} {...defaultProps} />,
			);

			expect(
				screen.queryByRole("button", { name: /edit/i }),
			).not.toBeInTheDocument();
			expect(
				screen.queryByRole("button", { name: /delete/i }),
			).not.toBeInTheDocument();
		});

		it("shows kebab menu with actions when handlers provided", () => {
			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					onEdit={vi.fn()}
					{...defaultProps}
				/>,
			);

			const kebabButtons = screen.getAllByRole("button");
			expect(kebabButtons.length).toBeGreaterThan(0);
		});

		it("shows collapsed payment with combined total when charges exist", () => {
			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					serviceChargesByPeriod={mockCharges}
					{...defaultProps}
				/>,
			);

			expect(screen.getByText("₫5,000,075")).toBeInTheDocument();
			expect(screen.getByText("inc. services")).toBeInTheDocument();
		});

		it("shows rent amount without inc. services when no charges", () => {
			renderWithProviders(
				<RentPaymentsList payments={mockPayments} {...defaultProps} />,
			);

			expect(screen.getByText("₫5,000,000")).toBeInTheDocument();
			expect(screen.queryByText("inc. services")).not.toBeInTheDocument();
		});
	});

	describe("Interactions", () => {
		it("calls onToggleStatus when status badge clicked", async () => {
			const user = userEvent.setup();
			const handleToggle = vi.fn();

			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					onToggleStatus={handleToggle}
					togglingPaymentId={null}
				/>,
			);

			await user.click(screen.getByText("Pending"));
			expect(handleToggle).toHaveBeenCalledWith(mockPayments[0]);
		});

		it("calls onEdit with payment when edit button clicked", async () => {
			const user = userEvent.setup();
			const handleEdit = vi.fn();

			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					onEdit={handleEdit}
					{...defaultProps}
				/>,
			);

			const kebabTriggers = screen.getAllByRole("button", { name: "" });
			await user.click(kebabTriggers[0]);
			await user.click(screen.getByRole("button", { name: /edit/i }));
			expect(handleEdit).toHaveBeenCalledWith(mockPayments[0]);
		});

		it("expands to show charge breakdown when clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					serviceChargesByPeriod={mockCharges}
					{...defaultProps}
				/>,
			);

			await user.click(screen.getByRole("button", { name: /01-2026/i }));

			expect(screen.getByText("Electricity")).toBeInTheDocument();
			expect(screen.getByText("₫75")).toBeInTheDocument();
			expect(screen.getByText(/500 kWh.*₫0/)).toBeInTheDocument();
		});

		it("shows previous and current readings for metered charges", async () => {
			const user = userEvent.setup();
			const meteredCharges: Record<string, ServiceCharge[]> = {
				"2026-01": [
					{
						serviceId: "svc-1",
						serviceName: "Electricity",
						pricingType: "variable",
						unitLabel: "kWh",
						unitPrice: 3500,
						flatAmount: null,
						usage: 100,
						isMetered: true,
						previousReading: 1000,
						currentReading: 1100,
						total: 350000,
					},
				],
			};
			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					serviceChargesByPeriod={meteredCharges}
					{...defaultProps}
				/>,
			);

			await user.click(screen.getByRole("button", { name: /01-2026/i }));

			expect(screen.getByText(/1000 → 1100 = 100 kWh/)).toBeInTheDocument();
		});

		it("shows the payer snapshot in expanded details", async () => {
			const user = userEvent.setup();
			const payment = {
				...mockPayments[0],
				payerTenantId: "tenant-1",
				payerName: "Anh Nguyen",
			};

			renderWithProviders(
				<RentPaymentsList
					payments={[payment]}
					serviceChargesByPeriod={mockCharges}
					{...defaultProps}
				/>,
			);

			await user.click(screen.getByRole("button", { name: /01-2026/i }));

			const paidByLabel = screen.getByText("Paid by");
			expect(paidByLabel).toBeInTheDocument();
			expect(screen.getByText("Anh Nguyen")).toBeInTheDocument();
			expect(paidByLabel.parentElement).toHaveClass("text-sm");

			const detailText =
				screen.getByText("Rent").closest(".space-y-2")?.textContent ?? "";
			expect(detailText.indexOf("Paid by")).toBeGreaterThan(
				detailText.indexOf("Electricity"),
			);
		});

		it("explains the payer snapshot from the payer row", async () => {
			const user = userEvent.setup();
			const payment = {
				...mockPayments[0],
				payerTenantId: "tenant-1",
				payerName: "Anh Nguyen",
			};

			renderWithProviders(
				<RentPaymentsList
					payments={[payment]}
					serviceChargesByPeriod={mockCharges}
					{...defaultProps}
				/>,
			);

			await user.click(screen.getByRole("button", { name: /01-2026/i }));
			await user.click(
				screen.getByRole("button", { name: /payer snapshot help/i }),
			);

			expect(
				screen.getByText(/saved when the payment is created/i),
			).toBeInTheDocument();
		});

		it("omits the payer line when the payment has no payer snapshot", async () => {
			const user = userEvent.setup();

			renderWithProviders(
				<RentPaymentsList
					payments={[mockPayments[0]]}
					serviceChargesByPeriod={mockCharges}
					{...defaultProps}
				/>,
			);

			await user.click(screen.getByRole("button", { name: /01-2026/i }));

			expect(screen.queryByText(/paid by/i)).not.toBeInTheDocument();
		});

		it("collapses expanded payment when clicked again", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					serviceChargesByPeriod={mockCharges}
					{...defaultProps}
				/>,
			);

			await user.click(screen.getByRole("button", { name: /01-2026/i }));
			expect(screen.getByText("Electricity")).toBeInTheDocument();

			await user.click(screen.getByRole("button", { name: /01-2026/i }));
			expect(screen.queryByText("Electricity")).not.toBeInTheDocument();
		});

		it("does not render expand button when payment has no charges", async () => {
			renderWithProviders(
				<RentPaymentsList payments={mockPayments} {...defaultProps} />,
			);

			expect(
				screen.queryByRole("button", { name: /01-2026/i }),
			).not.toBeInTheDocument();
			expect(screen.getByText(/01-2026/i)).toBeInTheDocument();
		});

		it("calls onDelete with payment when delete button clicked", async () => {
			const user = userEvent.setup();
			const handleDelete = vi.fn();

			renderWithProviders(
				<RentPaymentsList
					payments={mockPayments}
					onDelete={handleDelete}
					{...defaultProps}
				/>,
			);

			const kebabTriggers = screen.getAllByRole("button", { name: "" });
			await user.click(kebabTriggers[0]);
			await user.click(screen.getByRole("button", { name: /delete/i }));
			expect(handleDelete).toHaveBeenCalledWith(mockPayments[0]);
		});
	});
});
