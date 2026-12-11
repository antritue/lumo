import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Tenant } from "@/components/dashboard/tenants/types";
import type { RoomTenantState } from "@/components/dashboard/tenants/utils";
import { renderWithProviders } from "@/test/render";
import { RoomTenantRow } from "./room-tenant-row";

const tenant: Tenant = {
	id: "tenant-1",
	userId: "",
	roomId: "room-1",
	fullName: "Anh Nguyen",
	phone: "0901 234 567",
	email: "anh@example.com",
	notes: null,
};

const renderRow = (state: RoomTenantState) => {
	const onAdd = vi.fn();
	const onRemove = vi.fn();
	const onRetry = vi.fn();
	const view = renderWithProviders(
		<RoomTenantRow
			state={state}
			onAdd={onAdd}
			onRemove={onRemove}
			onRetry={onRetry}
		/>,
	);

	return { ...view, onAdd, onRemove, onRetry };
};

describe("RoomTenantRow", () => {
	describe("Display", () => {
		it("shows the tenant with contacts", () => {
			renderRow({ type: "occupied", tenant });

			const name = screen.getByText("Anh Nguyen");
			const phone = screen.getByText("0901 234 567");
			const email = screen.getByText("anh@example.com");
			expect(name.parentElement).toBe(phone.parentElement);
			expect(name.parentElement).toBe(email.parentElement);
		});

		it("omits missing contacts and separators", () => {
			const { container } = renderRow({
				type: "occupied",
				tenant: { ...tenant, phone: null, email: null },
			});

			expect(screen.getByText("Anh Nguyen")).toBeInTheDocument();
			expect(screen.queryByText("0901 234 567")).not.toBeInTheDocument();
			expect(container.textContent).not.toContain("·");
		});

		it("invites a tenant while the room is vacant", () => {
			renderRow({ type: "vacant" });

			expect(screen.getByText("No tenant yet")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "Add tenant" }),
			).toBeInTheDocument();
			expect(
				screen.queryByRole("button", { name: "Remove from room" }),
			).not.toBeInTheDocument();
		});

		it("shows a skeleton while the tenant loads", () => {
			const { container } = renderRow({ type: "loading" });

			expect(container.querySelector(".animate-shimmer")).toBeInTheDocument();
			expect(screen.queryByRole("button")).not.toBeInTheDocument();
		});

		it("shows a retry when the tenant fetch failed", () => {
			renderRow({ type: "failed" });

			expect(screen.getByText("Could not load tenant")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "Try again" }),
			).toBeInTheDocument();
		});
	});

	describe("Interactions", () => {
		it("calls onAdd from the vacant row", async () => {
			const user = userEvent.setup();
			const { onAdd } = renderRow({ type: "vacant" });

			await user.click(screen.getByRole("button", { name: "Add tenant" }));

			expect(onAdd).toHaveBeenCalledOnce();
		});

		it("calls onRemove from the occupied row", async () => {
			const user = userEvent.setup();
			const { onRemove } = renderRow({ type: "occupied", tenant });

			await user.click(
				screen.getByRole("button", { name: "Remove from room" }),
			);

			expect(onRemove).toHaveBeenCalledOnce();
		});

		it("calls onRetry from the failed row", async () => {
			const user = userEvent.setup();
			const { onRetry } = renderRow({ type: "failed" });

			await user.click(screen.getByRole("button", { name: "Try again" }));

			expect(onRetry).toHaveBeenCalledOnce();
		});
	});
});
