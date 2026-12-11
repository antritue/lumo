import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Tenant } from "@/components/dashboard/tenants/types";
import { renderWithProviders } from "@/test/render";
import { RoomDetailsSummary } from "./room-details-summary";

const tenant: Tenant = {
	id: "tenant-1",
	userId: "",
	roomId: "room-1",
	fullName: "Anh Nguyen",
	phone: "0901 234 567",
	email: "anh@example.com",
	notes: null,
};

const renderSummary = (
	props: Partial<Parameters<typeof RoomDetailsSummary>[0]> = {},
) =>
	renderWithProviders(
		<RoomDetailsSummary
			tenantState={{ type: "occupied", tenant }}
			notes={null}
			onAddTenant={vi.fn()}
			onRemoveTenant={vi.fn()}
			onRetryTenant={vi.fn()}
			{...props}
		/>,
	);

describe("RoomDetailsSummary", () => {
	it("renders the tenant row and notes", () => {
		renderSummary({ notes: "Test notes" });

		expect(screen.getByText("Tenant")).toBeInTheDocument();
		expect(screen.getByText("Anh Nguyen")).toBeInTheDocument();
		expect(screen.getByText("Note")).toBeInTheDocument();
		expect(screen.getByText("Test notes")).toBeInTheDocument();
	});

	it("renders the vacant row without a note row", () => {
		renderSummary({ tenantState: { type: "vacant" } });

		expect(screen.getByText("No tenant yet")).toBeInTheDocument();
		expect(screen.queryByText("Note")).not.toBeInTheDocument();
	});

	it("clamps long notes and toggles the full text", async () => {
		const user = userEvent.setup();
		const longNotes = "Long note ".repeat(20);
		renderSummary({ notes: longNotes });

		const notes = screen.getByText(longNotes.trim());
		expect(notes).toHaveClass("line-clamp-2");
		await user.click(screen.getByRole("button", { name: "Show more" }));
		expect(notes).not.toHaveClass("line-clamp-2");
		expect(
			screen.getByRole("button", { name: "Show less" }),
		).toBeInTheDocument();
	});
});
