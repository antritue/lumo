import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import type { Room } from "./types";
import { UpsertRoomDialog } from "./upsert-room-dialog";

describe("UpsertRoomDialog", () => {
	const mockRoom: Room = {
		id: "room-1",
		propertyId: "prop-1",
		name: "Room 101",
		monthlyRent: 3_200_000,
		notes: "Corner unit",
	};
	const mockOnOpenChange = vi.fn();
	const mockOnSave = vi.fn();
	const mockOnSaveBulk = vi.fn();

	beforeEach(() => {
		vi.resetAllMocks();
	});

	describe("Add mode", () => {
		it("displays dialog with empty inputs and add button", () => {
			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("heading", { name: /add room/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("textbox", { name: /room name/i }),
			).toHaveValue("");
			expect(
				within(dialog).getByRole("textbox", { name: /monthly rent/i }),
			).toHaveValue("");
			expect(
				within(dialog).getByRole("textbox", { name: /notes/i }),
			).toHaveValue("");
			expect(
				within(dialog).getByRole("button", { name: /add room/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: /cancel/i }),
			).toBeInTheDocument();
		});

		it("shows VND as the rent currency", () => {
			renderWithProviders(
				<UpsertRoomDialog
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

		it("disables submit button for empty or whitespace input", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const submitButton = within(dialog).getByRole("button", {
				name: /add room/i,
			});

			expect(submitButton).toBeDisabled();

			await user.type(input, "   ");
			expect(submitButton).toBeDisabled();

			await user.clear(input);
			await user.type(input, "Room 102");
			expect(submitButton).toBeEnabled();
		});

		it("calls onSave with null id, name, and optional fields on submit", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const rentInput = within(dialog).getByRole("textbox", {
				name: /monthly rent/i,
			});
			const notesInput = within(dialog).getByRole("textbox", {
				name: /notes/i,
			});
			const form = dialog.querySelector("form") as HTMLFormElement;

			await user.type(input, "  Room 102  ");
			fireEvent.change(rentInput, { target: { value: "750" } });
			await user.type(notesInput, "Second floor");
			fireEvent.submit(form);

			expect(mockOnSave).toHaveBeenCalledWith(
				null,
				"Room 102",
				750,
				"Second floor",
			);
		});

		it("formats large rent amounts with commas but saves raw number", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const rentInput = within(dialog).getByRole("textbox", {
				name: /monthly rent/i,
			});
			const form = dialog.querySelector("form") as HTMLFormElement;

			await user.type(input, "Room 102");
			await user.type(rentInput, "5000000");
			expect(rentInput).toHaveValue("5,000,000");
			fireEvent.submit(form);

			expect(mockOnSave).toHaveBeenCalledWith(null, "Room 102", 5000000, null);
		});

		it("calls onSave with null rent and notes when optional fields are empty", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });

			await user.type(input, "Room 103");
			await user.click(
				within(dialog).getByRole("button", { name: /add room/i }),
			);

			expect(mockOnSave).toHaveBeenCalledWith(null, "Room 103", null, null);
		});

		it("shows pending state while submitting and disables controls", async () => {
			const user = userEvent.setup();
			mockOnSave.mockImplementation(() => new Promise(() => {}));

			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });

			await user.type(input, "Room 104");
			await user.click(
				within(dialog).getByRole("button", { name: /add room/i }),
			);

			expect(dialog).toHaveAttribute("aria-busy", "true");
			expect(
				within(dialog).getByRole("button", { name: /adding/i }),
			).toBeDisabled();
			expect(input).toBeDisabled();
			expect(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			).toBeDisabled();
		});

		it("shows error dialog on failure", async () => {
			const user = userEvent.setup();
			mockOnSave.mockRejectedValue(new Error("API error"));

			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });

			await user.type(input, "Room 105");
			await user.click(
				within(dialog).getByRole("button", { name: /add room/i }),
			);

			expect(
				await screen.findByRole("heading", { name: /failed to add room/i }),
			).toBeInTheDocument();
		});

		it("calls onOpenChange(false) on cancel", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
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
	});

	describe("Bulk add mode", () => {
		const renderBulkDialog = () =>
			renderWithProviders(
				<UpsertRoomDialog
					mode="add"
					nextRoomNumber={3}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
					onSaveBulk={mockOnSaveBulk}
				/>,
			);

		it("shows the bulk switch in add mode", () => {
			renderBulkDialog();

			const dialog = screen.getByRole("dialog");
			const modeSwitch = within(dialog).getByRole("switch", {
				name: /create multiple rooms/i,
			});

			expect(modeSwitch).toHaveAttribute("aria-checked", "false");
			expect(within(modeSwitch).getByText("One room")).toBeInTheDocument();
			expect(
				within(modeSwitch).getByText("Multiple rooms"),
			).toBeInTheDocument();
		});

		it("hides the switch in edit mode", () => {
			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
					nextRoomNumber={3}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
					onSaveBulk={mockOnSaveBulk}
				/>,
			);

			expect(
				within(screen.getByRole("dialog")).queryByRole("switch"),
			).not.toBeInTheDocument();
		});

		it("replaces name and notes with the count field when enabled", async () => {
			const user = userEvent.setup();
			renderBulkDialog();

			const dialog = screen.getByRole("dialog");
			await user.click(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			);

			expect(
				within(dialog).queryByRole("textbox", { name: /room name/i }),
			).not.toBeInTheDocument();
			expect(
				within(dialog).queryByRole("textbox", { name: /notes/i }),
			).not.toBeInTheDocument();
			expect(
				within(dialog).getByRole("textbox", { name: /number of rooms/i }),
			).toHaveValue("");
			expect(
				within(dialog).getByRole("textbox", { name: /monthly rent/i }),
			).toBeInTheDocument();

			await user.type(
				within(dialog).getByRole("textbox", { name: /number of rooms/i }),
				"5",
			);
			expect(
				within(dialog).getByText(/rooms will be named 3 to 7/i),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("button", { name: /add 5 rooms/i }),
			).toBeInTheDocument();
		});

		it("keeps submit disabled until the count is valid", async () => {
			const user = userEvent.setup();
			renderBulkDialog();

			const dialog = screen.getByRole("dialog");
			await user.click(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			);

			const countInput = within(dialog).getByRole("textbox", {
				name: /number of rooms/i,
			});
			const submitButton = within(dialog).getByRole("button", {
				name: /add/i,
			});

			expect(submitButton).toBeDisabled();

			await user.type(countInput, "0");
			expect(submitButton).toBeDisabled();

			await user.clear(countInput);
			await user.type(countInput, "11");
			expect(submitButton).toBeDisabled();

			await user.clear(countInput);
			await user.type(countInput, "5");
			expect(submitButton).toBeEnabled();
		});

		it("calls onSaveBulk with the count and rent", async () => {
			const user = userEvent.setup();
			renderBulkDialog();

			const dialog = screen.getByRole("dialog");
			await user.click(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			);
			await user.type(
				within(dialog).getByRole("textbox", { name: /number of rooms/i }),
				"4",
			);

			const rentInput = within(dialog).getByRole("textbox", {
				name: /monthly rent/i,
			});
			fireEvent.change(rentInput, { target: { value: "1500" } });

			fireEvent.submit(dialog.querySelector("form") as HTMLFormElement);

			expect(mockOnSaveBulk).toHaveBeenCalledWith(4, 1500);
			expect(mockOnSave).not.toHaveBeenCalled();
		});

		it("shows the bulk error dialog on failure", async () => {
			const user = userEvent.setup();
			mockOnSaveBulk.mockRejectedValue(new Error("API error"));
			renderBulkDialog();

			const dialog = screen.getByRole("dialog");
			await user.click(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			);
			await user.type(
				within(dialog).getByRole("textbox", { name: /number of rooms/i }),
				"2",
			);
			fireEvent.submit(dialog.querySelector("form") as HTMLFormElement);

			expect(
				await screen.findByRole("heading", { name: /failed to add rooms/i }),
			).toBeInTheDocument();
		});
	});

	describe("Edit mode", () => {
		it("displays dialog with pre-filled values and save button", () => {
			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("heading", { name: /edit room/i }),
			).toBeInTheDocument();
			expect(
				within(dialog).getByRole("textbox", { name: /room name/i }),
			).toHaveValue("Room 101");
			expect(
				within(dialog).getByRole("textbox", { name: /monthly rent/i }),
			).toHaveValue("3,200,000");
			expect(
				within(dialog).getByRole("textbox", { name: /notes/i }),
			).toHaveValue("Corner unit");
			expect(
				within(dialog).getByRole("button", { name: /save/i }),
			).toBeInTheDocument();
		});

		it("disables save button for empty or whitespace input", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const saveButton = within(dialog).getByRole("button", { name: /save/i });

			await user.clear(input);
			expect(saveButton).toBeDisabled();

			await user.type(input, "   ");
			expect(saveButton).toBeDisabled();

			await user.clear(input);
			await user.type(input, "Updated Room");
			expect(saveButton).toBeEnabled();
		});

		it("calls onSave with room id, trimmed name, and optional fields", async () => {
			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const rentInput = within(dialog).getByRole("textbox", {
				name: /monthly rent/i,
			});
			const notesInput = within(dialog).getByRole("textbox", {
				name: /notes/i,
			});
			const form = dialog.querySelector("form") as HTMLFormElement;

			fireEvent.change(input, { target: { value: "  Room 201  " } });
			fireEvent.change(rentInput, { target: { value: "850" } });
			fireEvent.change(notesInput, { target: { value: "Updated notes" } });
			fireEvent.submit(form);

			expect(mockOnSave).toHaveBeenCalledWith(
				"room-1",
				"Room 201",
				850,
				"Updated notes",
			);
			await act(async () => {});
			expect(mockOnOpenChange).toHaveBeenCalledWith(false);
		});

		it("passes null rent when cleared in edit mode", async () => {
			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const rentInput = within(dialog).getByRole("textbox", {
				name: /monthly rent/i,
			});
			const form = dialog.querySelector("form") as HTMLFormElement;

			fireEvent.change(input, { target: { value: "Room 201" } });
			fireEvent.change(rentInput, { target: { value: "" } });
			fireEvent.submit(form);

			expect(mockOnSave).toHaveBeenCalledWith(
				"room-1",
				"Room 201",
				null,
				"Corner unit",
			);
		});

		it("calls onOpenChange(false) on cancel", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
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

		it("shows error dialog on update failure", async () => {
			const user = userEvent.setup();
			mockOnSave.mockRejectedValue(new Error("API error"));

			renderWithProviders(
				<UpsertRoomDialog
					mode="edit"
					room={mockRoom}
					open={true}
					onOpenChange={mockOnOpenChange}
					onSave={mockOnSave}
				/>,
			);

			const dialog = screen.getByRole("dialog");
			const input = within(dialog).getByRole("textbox", { name: /room name/i });
			const form = dialog.querySelector("form") as HTMLFormElement;

			await user.clear(input);
			await user.type(input, "Updated Room");
			fireEvent.submit(form);

			expect(
				await screen.findByRole("heading", { name: /failed to update room/i }),
			).toBeInTheDocument();
		});
	});
});
