import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { renderWithProviders } from "@/test/render";
import { RoomDetail } from "./room-detail";
import { useRoomsStore } from "./store";
import type { Room } from "./types";

vi.mock("next/navigation", () => ({
	useRouter: vi.fn(() => ({ push: vi.fn() })),
	useSearchParams: () => new URLSearchParams(),
}));

describe("RoomDetail", () => {
	const mockRoom: Room = {
		id: "room-1",
		propertyId: "prop-1",
		name: "Room 101",
		monthlyRent: 1500000,
		notes: "Test notes",
	};

	beforeEach(() => {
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

		it("marks the room vacant in the header when it has no active tenant", () => {
			useTenantsStore.setState({ tenants: [] });

			renderWithProviders(<RoomDetail room={mockRoom} />);

			expect(screen.queryByText("Tenant")).not.toBeInTheDocument();
			expect(screen.getByText("Vacant")).toBeInTheDocument();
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

		it("opens add payment dialog when add payment is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<RoomDetail room={mockRoom} />);
			await user.click(screen.getByRole("button", { name: /add payment/i }));

			expect(screen.getByText(/payment period/i)).toBeInTheDocument();
		});

		it("opens the upgrade dialog instead of the payment dialog when payments are locked", async () => {
			const user = userEvent.setup();
			renderWithProviders(
				<RoomDetail room={{ ...mockRoom, paymentLocked: true }} />,
			);

			await user.click(
				screen.getByRole("button", { name: /payment records locked/i }),
			);

			expect(
				screen.getByRole("heading", { name: /upgrade for unlimited rooms/i }),
			).toBeInTheDocument();
			expect(screen.queryByText(/payment period/i)).not.toBeInTheDocument();
		});
	});
});
