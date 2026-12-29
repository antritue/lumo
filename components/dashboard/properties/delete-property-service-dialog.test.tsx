import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { DeletePropertyServiceDialog } from "./delete-property-service-dialog";

describe("DeletePropertyServiceDialog", () => {
	const mockService = {
		id: "svc-1",
		serviceName: "WiFi",
	};
	const mockOnOpenChange = vi.fn();
	const mockOnDelete = vi.fn();

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("Display", () => {
		it("does not display when closed", () => {
			renderWithProviders(
				<DeletePropertyServiceDialog
					service={mockService}
					open={false}
					onOpenChange={mockOnOpenChange}
					onDelete={mockOnDelete}
				/>,
			);

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		});

		it("displays dialog with all elements when open", () => {
			renderWithProviders(
				<DeletePropertyServiceDialog
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onDelete={mockOnDelete}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const heading = within(dialog).getByRole("heading", {
				name: /delete service/i,
			});

			expect(heading).toBeInTheDocument();
			expect(heading.querySelector("svg")).toBeInTheDocument();
			expect(
				within(dialog).getByText(/remove it from all rooms/i),
			).toBeInTheDocument();
			expect(
				within(dialog).getByText(/past payment records will not be affected/i),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: /delete service/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: /cancel/i }),
			).toBeInTheDocument();
		});
	});

	describe("Interactions", () => {
		it("calls onDelete with service id when delete button is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<DeletePropertyServiceDialog
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onDelete={mockOnDelete}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const deleteButton = within(dialog).getByRole("button", {
				name: /delete service/i,
			});

			await user.click(deleteButton);

			expect(mockOnDelete).toHaveBeenCalledWith("svc-1");
		});

		it("shows pending state while deleting and keeps the dialog content", async () => {
			const user = userEvent.setup();
			mockOnDelete.mockReturnValueOnce(new Promise(() => {}));
			renderWithProviders(
				<DeletePropertyServiceDialog
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onDelete={mockOnDelete}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const deleteButton = within(dialog).getByRole("button", {
				name: /delete service/i,
			});
			await user.click(deleteButton);

			expect(dialog).toHaveAttribute("aria-busy", "true");
			expect(
				within(dialog).getByRole("button", { name: /deleting/i }),
			).toBeDisabled();
			expect(within(dialog).getByText(/remove it from/i)).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: /cancel/i }),
			).toBeDisabled();
		});

		it("shows error dialog on delete failure", async () => {
			const user = userEvent.setup();
			const onDelete = vi.fn().mockRejectedValue(new Error("API error"));
			renderWithProviders(
				<DeletePropertyServiceDialog
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onDelete={onDelete}
				/>,
			);

			const deleteButton = screen.getByRole("button", {
				name: /delete service/i,
			});
			await user.click(deleteButton);

			expect(
				await screen.findByText(/problem deleting this service/i),
			).toBeInTheDocument();
		});

		it("closes dialog without calling onDelete when cancel is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<DeletePropertyServiceDialog
					service={mockService}
					open={true}
					onOpenChange={mockOnOpenChange}
					onDelete={mockOnDelete}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const cancelButton = within(dialog).getByRole("button", {
				name: /cancel/i,
			});

			await user.click(cancelButton);

			expect(mockOnOpenChange).toHaveBeenCalledWith(false);
			expect(mockOnDelete).not.toHaveBeenCalled();
		});
	});
});
