import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBillingStore } from "@/components/dashboard/billing/store";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { renderWithProviders } from "@/test/render";
import { RoomDetail } from "./room-detail";
import { useRoomsStore } from "./store";
import type { Room } from "./types";

vi.mock("next/navigation", () => ({
	useRouter: vi.fn(() => ({ push: vi.fn() })),
	useSearchParams: () => new URLSearchParams(),
}));

Object.defineProperty(global, "crypto", {
	value: { randomUUID: () => "test-uuid" },
});

const mockBillingOrder = {
	id: "order-1",
	plan: "quarterly" as const,
	amountVnd: 300_000,
	qrUrl:
		"https://vietqr.app/img?acc=0000000001&bank=VPB&amount=300000&des=LUMOA1B2C3",
	bankName: "VPB",
	accountNumber: "0000000001",
	accountHolder: "Preview",
	memo: "LUMOA1B2C3",
	createdAt: "2026-12-12T00:00:00.000Z",
};

describe("RoomDetail", () => {
	const mockRoom: Room = {
		id: "room-1",
		propertyId: "prop-1",
		name: "Room 101",
		monthlyRent: 1500000,
		notes: "Test notes",
	};

	beforeEach(() => {
		useBillingStore.setState({
			status: {
				tier: null,
				isPaid: false,
				roomLimit: 10,
				roomCount: 0,
				paidThrough: null,
			},
			pendingOrder: mockBillingOrder,
			billingStatus: "loaded",
		});
		useRoomsStore.setState({ rooms: [mockRoom] });
		useTenantsStore.setState({
			tenants: [
				{
					id: "tenant-1",
					userId: "",
					roomId: "room-1",
					fullName: "Anh Nguyen",
					phone: "0901 234 567",
					email: "anh@example.com",
					notes: null,
				},
			],
			tenantRequest: null,
		});
	});

	describe("Display", () => {
		it("renders all sections", () => {
			renderWithProviders(<RoomDetail room={mockRoom} />);

			expect(
				screen.getByRole("heading", { name: /room 101/i }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("heading", { name: /services/i }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("heading", { name: /payment records/i }),
			).toBeInTheDocument();
			expect(screen.getByText("Tenant")).toBeInTheDocument();
			expect(screen.getByText("Anh Nguyen")).toBeInTheDocument();
			expect(screen.getByText("Note")).toBeInTheDocument();
			expect(screen.getByText("Test notes")).toBeInTheDocument();
		});

		it("marks the room vacant and invites a tenant when it has no active tenant", () => {
			useTenantsStore.setState({ tenants: [] });

			renderWithProviders(<RoomDetail room={mockRoom} />);

			expect(screen.getByText("Vacant")).toBeInTheDocument();
			expect(screen.getByText("Tenant")).toBeInTheDocument();
			expect(screen.getByText("No tenant yet")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /add tenant/i }),
			).toBeInTheDocument();
			expect(screen.getByText("Note")).toBeInTheDocument();
		});
	});

	describe("Interactions", () => {
		it("opens edit dialog when edit button is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<RoomDetail room={mockRoom} />);

			await user.click(screen.getByRole("button", { name: /edit/i }));

			expect(
				screen.getByRole("heading", { name: /edit room/i }),
			).toBeInTheDocument();
		});

		it("opens delete dialog when delete button is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<RoomDetail room={mockRoom} />);

			await user.click(screen.getByRole("button", { name: /delete/i }));

			expect(
				screen.getByRole("heading", { name: /delete room\?/i }),
			).toBeInTheDocument();
		});

		it("adds a tenant from the vacant room tenant section", async () => {
			const user = userEvent.setup();
			useTenantsStore.setState({ tenants: [], tenantRequest: null });

			renderWithProviders(<RoomDetail room={mockRoom} />);

			await user.click(screen.getByRole("button", { name: /add tenant/i }));

			const dialog = screen.getByRole("dialog");
			await user.type(within(dialog).getByLabelText("Full name"), "Binh Le");

			const form = within(dialog)
				.getByRole("button", { name: "Add tenant" })
				.closest("form");
			fireEvent.submit(form as HTMLFormElement);

			await waitFor(() =>
				expect(screen.getByText("Binh Le")).toBeInTheDocument(),
			);
			expect(screen.queryByText("Vacant")).not.toBeInTheDocument();
		});

		it("removes the tenant from the room", async () => {
			const user = userEvent.setup();
			renderWithProviders(<RoomDetail room={mockRoom} />);

			await user.click(
				screen.getByRole("button", { name: "Remove from room" }),
			);

			expect(
				screen.getByRole("heading", {
					name: "Move Anh Nguyen to Inactive?",
				}),
			).toBeInTheDocument();

			await user.click(screen.getByRole("button", { name: "Deactivate" }));

			await waitFor(() =>
				expect(screen.getByText("No tenant yet")).toBeInTheDocument(),
			);
			expect(screen.queryByText("Anh Nguyen")).not.toBeInTheDocument();
			expect(screen.getByText("Vacant")).toBeInTheDocument();
		});

		it("opens add payment dialog when add payment is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<RoomDetail room={mockRoom} />);
			await user.click(screen.getByRole("button", { name: /add payment/i }));

			expect(screen.getByText(/payment period/i)).toBeInTheDocument();
		});

		it("opens the upgrade dialog from the lock notice when payments are locked", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<RoomDetail room={{ ...mockRoom, paymentLocked: true }} />,
			);

			await user.click(screen.getByRole("button", { name: /see plans/i }));

			expect(
				screen.getByRole("heading", { name: /scan with vietqr/i }),
			).toBeInTheDocument();
			expect(screen.queryByText(/payment period/i)).not.toBeInTheDocument();
		});
	});
});
