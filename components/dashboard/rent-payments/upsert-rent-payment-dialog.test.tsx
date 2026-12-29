import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import type { PaymentRecord, ServiceCharge } from "./types";
import { UpsertRentPaymentDialog } from "./upsert-rent-payment-dialog";

type DialogProps = ComponentProps<typeof UpsertRentPaymentDialog>;
type User = ReturnType<typeof userEvent.setup>;

describe("UpsertRentPaymentDialog", () => {
	const mockPayment: PaymentRecord = {
		id: "1",
		roomId: "room-1",
		period: "2026-01",
		rentAmount: 1000,
		status: "pending",
		payerTenantId: null,
		payerName: null,
	};
	const takenPayment: PaymentRecord = {
		...mockPayment,
		id: "p1",
		status: "paid",
	};
	const mockOnOpenChange = vi.fn();
	const mockOnSave = vi.fn().mockResolvedValue("payment-1");
	const mockOnSaveServiceCharges = vi.fn().mockResolvedValue(undefined);
	const mockServiceCharges: ServiceCharge[] = [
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
		{
			serviceId: "svc-2",
			serviceName: "Water",
			pricingType: "flat",
			unitLabel: null,
			unitPrice: null,
			flatAmount: 50,
			usage: null,
			total: 50,
		},
	];
	const partialServiceCharges: ServiceCharge[] = [
		{ ...mockServiceCharges[0], usage: null, total: 0 },
		mockServiceCharges[1],
	];

	const meteredCharge = (
		overrides: Partial<ServiceCharge> = {},
	): ServiceCharge => ({
		serviceId: "svc-1",
		serviceName: "Electricity",
		pricingType: "variable",
		unitLabel: "kWh",
		unitPrice: 3500,
		flatAmount: null,
		usage: null,
		isMetered: true,
		previousReading: 1000,
		currentReading: null,
		total: 0,
		...overrides,
	});

	const completedMeteredCharge = (
		previousReading: number,
		currentReading: number,
	): ServiceCharge =>
		meteredCharge({
			usage: currentReading - previousReading,
			previousReading,
			currentReading,
			total: (currentReading - previousReading) * 3500,
		});

	function renderDialog(props: Partial<DialogProps> = {}, strict = false) {
		const dialog = (
			<UpsertRentPaymentDialog
				mode="add"
				open={true}
				onOpenChange={mockOnOpenChange}
				onSave={mockOnSave}
				initialServiceCharges={[]}
				isPaymentLocked={false}
				{...props}
			/>
		);

		renderWithProviders(strict ? <StrictMode>{dialog}</StrictMode> : dialog);

		return screen.getByRole("dialog");
	}

	async function selectMonth(user: User, name: RegExp) {
		await user.click(screen.getByRole("combobox"));
		await user.click(screen.getByRole("button", { name }));
	}

	async function selectPreviousDecember(user: User) {
		await user.click(screen.getByRole("combobox"));
		const previousYearButton = screen
			.getAllByRole("button")
			.find((button) => button.querySelector("svg.lucide-chevron-left"));
		if (!previousYearButton) throw new Error("Previous year button not found");
		await user.click(previousYearButton);
		await user.click(screen.getByRole("button", { name: /dec/i }));
	}

	function submitForm(dialog: HTMLElement) {
		const form = dialog.querySelector("form");
		if (!form) throw new Error("Form not found");
		fireEvent.submit(form);
	}

	beforeEach(() => {
		vi.setSystemTime(new Date("2026-01-25"));
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("Display", () => {
		it("displays add mode with current month and default amount", () => {
			const dialog = renderDialog({ defaultAmount: 1500 });

			expect(
				within(dialog).getByRole("heading", { name: /add payment/i }),
			).toBeInTheDocument();

			const today = new Date();
			const month = (today.getMonth() + 1).toString().padStart(2, "0");
			expect(
				within(dialog).getByRole("combobox", { name: /payment period/i }),
			).toHaveTextContent(`${month}-${today.getFullYear()}`);
			expect(within(dialog).getByLabelText(/rent/i)).toHaveValue("1,500");
			expect(within(dialog).getByLabelText(/pending/i)).toBeChecked();
		});

		it("displays edit mode with payment data", () => {
			const dialog = renderDialog({ mode: "edit", payment: mockPayment });

			expect(
				within(dialog).getByRole("heading", { name: /edit payment record/i }),
			).toBeInTheDocument();
			expect(within(dialog).getByLabelText(/rent/i)).toHaveValue("1,000");
			expect(within(dialog).getByLabelText(/pending/i)).toBeChecked();
		});

		it("fixes the period in edit mode when payments are locked", () => {
			const dialog = renderDialog({
				mode: "edit",
				payment: mockPayment,
				isPaymentLocked: true,
			});

			expect(
				within(dialog).queryByRole("combobox", { name: /payment period/i }),
			).not.toBeInTheDocument();
		});
	});

	describe("Validation", () => {
		it("disables save and blocks submit for invalid amounts", async () => {
			const user = userEvent.setup();
			const dialog = renderDialog();
			const amountInput = within(dialog).getByLabelText(/rent/i);
			const saveButton = within(dialog).getByRole("button", { name: /save/i });

			expect(saveButton).toBeDisabled();

			await user.type(amountInput, "0");
			expect(saveButton).toBeDisabled();

			await user.clear(amountInput);
			await user.type(amountInput, ".");
			expect(saveButton).toBeDisabled();
			submitForm(dialog);
			expect(mockOnSave).not.toHaveBeenCalled();

			await user.clear(amountInput);
			await user.type(amountInput, "1200");
			expect(saveButton).not.toBeDisabled();
		});

		it("disables save and blocks submit when the month is taken", async () => {
			const user = userEvent.setup();
			const dialog = renderDialog({ existingPayments: [takenPayment] });
			const saveButton = within(dialog).getByRole("button", { name: /save/i });

			expect(saveButton).toBeDisabled();

			await user.type(within(dialog).getByLabelText(/rent/i), "1000");
			submitForm(dialog);
			expect(mockOnSave).not.toHaveBeenCalled();
		});
	});

	describe("Interactions", () => {
		describe("PaymentFlow", () => {
			it("saves payment with correct data in add mode", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog();

				await selectMonth(user, /mar/i);
				await user.type(within(dialog).getByLabelText(/rent/i), "1500");
				await user.click(within(dialog).getByLabelText(/paid/i));
				const saveButton = within(dialog).getByRole("button", {
					name: /save/i,
				});
				expect(saveButton).toHaveAttribute("type", "submit");
				await user.click(saveButton);

				expect(mockOnSave).toHaveBeenCalledWith(
					null,
					`${new Date().getFullYear()}-03`,
					1500,
					"paid",
				);
				expect(mockOnOpenChange).toHaveBeenCalledWith(false);
			});

			it("saves payment with correct data in edit mode", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog({ mode: "edit", payment: mockPayment });

				await selectMonth(user, /mar/i);
				const amountInput = within(dialog).getByLabelText(/rent/i);
				await user.clear(amountInput);
				await user.type(amountInput, "1500");
				await user.click(within(dialog).getByRole("button", { name: /save/i }));

				expect(mockOnSave).toHaveBeenCalledWith(
					"1",
					"2026-03",
					1500,
					"pending",
				);
				expect(mockOnOpenChange).toHaveBeenCalledWith(false);
			});

			it("shows pending state while saving and disables controls", async () => {
				const onSave = vi.fn(() => new Promise<string>(() => {}));
				const dialog = renderDialog({ onSave });
				const rentInput = within(dialog).getByLabelText(/rent/i);

				await userEvent.setup().type(rentInput, "1200");
				fireEvent.click(within(dialog).getByRole("button", { name: /save/i }));

				expect(onSave).toHaveBeenCalledWith(null, "2026-01", 1200, "pending");
				expect(dialog).toHaveAttribute("aria-busy", "true");
				expect(
					within(dialog).getByRole("button", { name: /saving/i }),
				).toBeDisabled();
				expect(rentInput).toBeDisabled();
				expect(
					within(dialog).getByRole("button", { name: /cancel/i }),
				).toBeDisabled();
			});

			it("shows error dialog on save failure and restores form", async () => {
				const onSave = vi.fn().mockRejectedValue(new Error("API error"));
				const dialog = renderDialog({ onSave });
				const saveButton = within(dialog).getByRole("button", {
					name: /save/i,
				});

				await userEvent
					.setup()
					.type(within(dialog).getByLabelText(/rent/i), "1200");
				fireEvent.click(saveButton);

				expect(
					await screen.findByText(/problem adding this payment/i),
				).toBeInTheDocument();
				expect(screen.getByLabelText(/rent/i)).toBeInTheDocument();
			});

			it("closes dialog without saving on cancel", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog();

				await user.click(
					within(dialog).getByRole("button", { name: /cancel/i }),
				);

				expect(mockOnOpenChange).toHaveBeenCalledWith(false);
				expect(mockOnSave).not.toHaveBeenCalled();
			});
		});

		describe("ServiceCharges", () => {
			it("does not render service charges section when initialServiceCharges is empty", () => {
				const dialog = renderDialog();

				expect(
					within(dialog).queryByText("Electricity"),
				).not.toBeInTheDocument();
				expect(within(dialog).queryByText("Water")).not.toBeInTheDocument();
			});

			it("shows combined rent and service charges total in summary", () => {
				renderDialog({
					defaultAmount: 1000,
					initialServiceCharges: mockServiceCharges,
				});

				expect(screen.getByText("1.000₫")).toBeInTheDocument();
				expect(screen.getByText("125₫")).toBeInTheDocument();
				expect(screen.getByText("1.125₫")).toBeInTheDocument();
			});

			it("updates flat and usage charges and saves their totals", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog({
					defaultAmount: 1000,
					initialServiceCharges: mockServiceCharges,
					onSaveServiceCharges: mockOnSaveServiceCharges,
				});

				const flatInput = within(dialog).getByDisplayValue("50");
				await user.clear(flatInput);
				await user.type(flatInput, "75");

				const usageInput = within(dialog).getByDisplayValue("500");
				await user.clear(usageInput);
				await user.type(usageInput, "600");

				await user.click(within(dialog).getByRole("button", { name: /save/i }));

				const savedCharges = mockOnSaveServiceCharges.mock
					.calls[0][1] as ServiceCharge[];
				expect(savedCharges.find((c) => c.serviceId === "svc-2")).toMatchObject(
					{ flatAmount: 75, total: 75 },
				);
				expect(savedCharges.find((c) => c.serviceId === "svc-1")).toMatchObject(
					{ usage: 600, total: 90 },
				);
			});

			it("renders and saves charges in edit mode", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog({
					mode: "edit",
					payment: mockPayment,
					initialServiceCharges: mockServiceCharges,
					onSaveServiceCharges: mockOnSaveServiceCharges,
				});

				expect(screen.getByText("Electricity")).toBeInTheDocument();
				expect(screen.getByText("Water")).toBeInTheDocument();
				expect(within(dialog).getByLabelText(/rent/i)).toHaveValue("1,000");

				await user.click(within(dialog).getByRole("button", { name: /save/i }));

				expect(mockOnSaveServiceCharges).toHaveBeenCalledWith(
					"2026-01",
					mockServiceCharges.map((c) => ({ ...c })),
					"payment-1",
				);
			});

			it("updates filled progress from partial to complete", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog({
					initialServiceCharges: partialServiceCharges,
				});

				const partialBadge = screen.getByText("1/2");
				expect(partialBadge.className).toContain("bg-amber-500/10");
				expect(partialBadge.className).toContain("text-amber-600");

				await user.type(
					within(dialog).getByLabelText("Electricity usage"),
					"100",
				);

				const completeBadge = screen.getByText("2/2");
				expect(completeBadge.className).toContain("bg-green-500/10");
			});

			it("renders reading inputs and derives usage for a metered charge", async () => {
				const user = userEvent.setup();
				renderDialog({
					defaultAmount: 1000,
					initialServiceCharges: [meteredCharge()],
					onSaveServiceCharges: mockOnSaveServiceCharges,
				});

				await user.type(
					screen.getByLabelText("Electricity current reading"),
					"1100",
				);
				await user.click(screen.getByRole("button", { name: /save/i }));

				expect(mockOnSaveServiceCharges).toHaveBeenCalled();
				const [, charges] = mockOnSaveServiceCharges.mock.calls[0];
				expect(charges[0]).toMatchObject({ usage: 100, total: 350000 });
			});

			it("auto-fills and recomputes readings under StrictMode", async () => {
				const user = userEvent.setup();
				renderDialog(
					{
						initialServiceCharges: [meteredCharge({ previousReading: null })],
						serviceChargesByPeriod: {
							"2025-11": [completedMeteredCharge(800, 900)],
							"2025-12": [completedMeteredCharge(900, 1000)],
						},
					},
					true,
				);

				expect(
					screen.getByLabelText("Electricity previous reading"),
				).toHaveValue("1000");

				await selectPreviousDecember(user);

				expect(
					screen.getByLabelText("Electricity previous reading"),
				).toHaveValue("900");
			});

			it("preserves a manually edited previous reading when the period changes", async () => {
				const user = userEvent.setup();
				renderDialog({
					initialServiceCharges: [meteredCharge({ previousReading: null })],
					serviceChargesByPeriod: {
						"2025-12": [completedMeteredCharge(900, 1000)],
					},
				});

				const previous = screen.getByLabelText("Electricity previous reading");
				expect(previous).toHaveValue("1000");
				await user.clear(previous);
				await user.type(previous, "950");

				await selectPreviousDecember(user);

				expect(
					screen.getByLabelText("Electricity previous reading"),
				).toHaveValue("950");
			});

			it("shows required-reading feedback on blur and blocks submit", async () => {
				const user = userEvent.setup();
				const dialog = renderDialog({
					defaultAmount: 1000,
					initialServiceCharges: [meteredCharge()],
					onSaveServiceCharges: mockOnSaveServiceCharges,
				});
				const saveButton = within(dialog).getByRole("button", {
					name: /save/i,
				});

				expect(
					screen.queryByText(/both readings are required/i),
				).not.toBeInTheDocument();
				expect(
					screen.queryByText(/current reading is lower than previous/i),
				).not.toBeInTheDocument();
				expect(saveButton).toBeDisabled();

				const current = screen.getByLabelText("Electricity current reading");
				await user.type(current, "1000");
				await user.clear(current);
				fireEvent.blur(current);

				expect(
					screen.getByText(/both readings are required/i),
				).toBeInTheDocument();
				expect(current).toHaveAttribute("aria-invalid", "true");
				expect(saveButton).toBeDisabled();

				submitForm(dialog);
				expect(mockOnSave).not.toHaveBeenCalled();
				expect(mockOnSaveServiceCharges).not.toHaveBeenCalled();
			});
		});
	});
});
