import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { DuplicatePropertyServiceError } from "./property-services-store";
import { UpsertPropertyServiceDialog } from "./upsert-property-service-dialog";

describe("UpsertPropertyServiceDialog", () => {
	const mockService = {
		id: "svc-1",
		serviceName: "WiFi",
		unitLabel: null,
		pricingType: "flat" as const,
		flatAmount: 15,
		unitPrice: null,
	};
	const mockOnOpenChange = vi.fn();
	const mockOnSave = vi.fn();

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("Display", () => {
		it("displays add mode with empty fields", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("heading", { name: /add service/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("textbox", { name: /service name/i }),
			).toHaveValue("");

			await user.click(within(dialog).getByRole("radio", { name: /usage/i }));

			expect(
				within(dialog).getByRole("textbox", { name: /unit price/i }),
			).toHaveValue("");
			expect(
				within(dialog).getByRole("textbox", { name: /^unit \(optional\)/i }),
			).toHaveValue("");
		});

		it("shows VND as the service currency", () => {
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			expect(
				within(screen.getByRole("dialog")).getByText("VND"),
			).toBeInTheDocument();
		});

		it("hides unit label when pricing is flat", () => {
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).queryByRole("textbox", { name: /unit/i }),
			).not.toBeInTheDocument();
		});

		it("displays edit mode with service data", () => {
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="edit"
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("heading", { name: /edit service/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("textbox", { name: /service name/i }),
			).toHaveValue("WiFi");
		});
	});

	describe("Interactions", () => {
		it("disables save button when name is empty", () => {
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			expect(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: /add service/i,
				}),
			).toBeDisabled();
		});

		it("enables save button when name is entered", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", {
				name: /service name/i,
			});
			const saveButton = within(dialog).getByRole("button", {
				name: /add service/i,
			});

			expect(saveButton).toBeDisabled();

			await user.type(input, "Electricity");
			expect(saveButton).toBeEnabled();
		});

		it("saves service with correct data in add mode", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /service name/i,
			});
			const saveButton = within(dialog).getByRole("button", {
				name: /add service/i,
			});

			await user.type(nameInput, "Cleaning");
			await user.click(saveButton);

			expect(mockOnSave).toHaveBeenCalledWith(
				null,
				"Cleaning",
				null,
				"flat",
				null,
				null,
				false,
			);
			expect(mockOnOpenChange).toHaveBeenCalledWith(false);
		});

		it("saves service with variable pricing in add mode", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /service name/i,
			});
			const variableRadio = within(dialog).getByRole("radio", {
				name: /usage/i,
			});

			await user.type(nameInput, "Electricity");
			await user.click(variableRadio);

			const amountInput =
				within(dialog).getByPlaceholderText(/price per unit/i);
			await user.type(amountInput, "0.15");

			const form = within(dialog)
				.getByRole("button", { name: /add service/i })
				.closest("form");
			expect(form).not.toBeNull();
			fireEvent.submit(form as HTMLFormElement);

			expect(mockOnSave).toHaveBeenCalledWith(
				null,
				"Electricity",
				null,
				"variable",
				null,
				0.15,
				false,
			);
		});

		it("saves service with correct data in edit mode", async () => {
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="edit"
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const form = within(dialog)
				.getByRole("button", { name: /save/i })
				.closest("form");
			expect(form).not.toBeNull();
			fireEvent.submit(form as HTMLFormElement);

			await new Promise((resolve) => setTimeout(resolve, 0));

			expect(mockOnSave).toHaveBeenCalledWith(
				"svc-1",
				"WiFi",
				null,
				"flat",
				15,
				null,
				false,
			);
			expect(mockOnOpenChange).toHaveBeenCalledWith(false);
		});

		it("shows pending state while saving and disables controls", async () => {
			const onSave = vi.fn(() => new Promise<void>(() => {}));
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={vi.fn()}
					onSave={onSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /service name/i,
			});
			const saveButton = within(dialog).getByRole("button", {
				name: /add service/i,
			});

			await userEvent.setup().type(nameInput, "Test");
			fireEvent.click(saveButton);

			expect(dialog).toHaveAttribute("aria-busy", "true");
			expect(
				within(dialog).getByRole("button", { name: /adding/i }),
			).toBeDisabled();
			expect(nameInput).toBeDisabled();
			expect(
				within(dialog).getByRole("button", { name: /cancel/i }),
			).toBeDisabled();
		});

		it("shows error dialog on save failure and restores form", async () => {
			const onSave = vi.fn().mockRejectedValue(new Error("API error"));
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={vi.fn()}
					onSave={onSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /service name/i,
			});
			const saveButton = within(dialog).getByRole("button", {
				name: /add service/i,
			});

			await userEvent.setup().type(nameInput, "Test");
			fireEvent.click(saveButton);

			expect(
				await screen.findByText(/problem adding this service/i),
			).toBeInTheDocument();
			expect(
				screen.getByRole("textbox", { name: /service name/i, hidden: true }),
			).toBeInTheDocument();
		});

		it("shows duplicate service error when name already exists", async () => {
			const onSave = vi
				.fn()
				.mockRejectedValue(new DuplicatePropertyServiceError());
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={vi.fn()}
					onSave={onSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /service name/i,
			});
			const saveButton = within(dialog).getByRole("button", {
				name: /add service/i,
			});

			await userEvent.setup().type(nameInput, "WiFi");
			fireEvent.click(saveButton);

			expect(
				await screen.findByText("Service already exists"),
			).toBeInTheDocument();
			expect(
				screen.getByText(/a service with this name already exists/i),
			).toBeInTheDocument();
		});

		it("shows update error message in edit mode", async () => {
			const onSave = vi.fn().mockRejectedValue(new Error("API error"));
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="edit"
					service={mockService}
					open={true}
					onOpenChange={vi.fn()}
					onSave={onSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const form = within(dialog)
				.getByRole("button", { name: /save/i })
				.closest("form");
			expect(form).not.toBeNull();
			fireEvent.submit(form as HTMLFormElement);

			expect(
				await screen.findByText(/problem updating this service/i),
			).toBeInTheDocument();
			expect(
				screen.getByRole("textbox", { name: /service name/i, hidden: true }),
			).toBeInTheDocument();
		});

		it("closes dialog without saving on cancel", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			await user.click(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: /cancel/i,
				}),
			);

			expect(mockOnOpenChange).toHaveBeenCalledWith(false);
			expect(mockOnSave).not.toHaveBeenCalled();
		});

		it("saves metered variable service in add mode", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			await user.type(
				within(dialog).getByRole("textbox", { name: /service name/i }),
				"Electricity",
			);
			await user.click(within(dialog).getByRole("radio", { name: /usage/i }));
			await user.click(
				within(dialog).getByRole("checkbox", { name: /meter/i }),
			);

			const form = within(dialog)
				.getByRole("button", { name: /add service/i })
				.closest("form");
			expect(form).not.toBeNull();
			fireEvent.submit(form as HTMLFormElement);

			expect(mockOnSave).toHaveBeenCalledWith(
				null,
				"Electricity",
				null,
				"variable",
				null,
				null,
				true,
			);
		});

		it("explains meter readings without toggling the checkbox", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertPropertyServiceDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			await user.click(within(dialog).getByRole("radio", { name: /usage/i }));

			const checkbox = within(dialog).getByRole("checkbox", { name: /meter/i });
			await user.click(
				within(dialog).getByRole("button", { name: /meter reading help/i }),
			);

			expect(checkbox).not.toBeChecked();
			expect(
				screen.getByText(/work out the usage and charge/i),
			).toBeInTheDocument();
		});
	});
});
