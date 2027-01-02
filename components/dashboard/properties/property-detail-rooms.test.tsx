import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBillingStore } from "@/components/dashboard/billing/store";
import type { Tenant } from "@/components/dashboard/tenants/types";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { DEMO_ROOM_IDS } from "@/lib/constants";
import { renderWithProviders } from "@/test/render";
import { RoomLimitReachedError, useRoomsStore } from "../rooms/store";
import type { Room } from "../rooms/types";
import { useTenantsStore } from "../tenants/store";
import { PropertyDetailRooms } from "./property-detail-rooms";

const mockRoom = (overrides: Partial<Room> = {}): Room => ({
	id: "1",
	propertyId: "prop-1",
	name: "Room 101",
	monthlyRent: null,
	notes: null,
	...overrides,
});

const mockTenant = (overrides: Partial<Tenant> = {}): Tenant => ({
	id: "tenant-1",
	userId: "",
	roomId: "1",
	fullName: "Anh Nguyen",
	phone: null,
	email: null,
	notes: null,
	...overrides,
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

describe("PropertyDetailRooms", () => {
	beforeEach(() => {
		vi.clearAllMocks();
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
		useTenantsStore.getState().clearStore();
		useTenantsStore.setState({ fetchTenants: vi.fn() });
		useTourStore.getState().clearStore();
		useRoomsStore.setState({
			rooms: [],
			propertyRoomsRequest: null,
			fetchRoomsByPropertyId: vi.fn(),
			createRoom: vi.fn(),
			createRooms: vi.fn(),
			updateRoom: vi.fn(),
			deleteRoom: vi.fn(),
		});
	});

	describe("Display", () => {
		it("shows section title and room count", () => {
			useRoomsStore.setState({
				rooms: [mockRoom(), mockRoom({ id: "2", name: "Room 102" })],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(screen.getByText("Rooms")).toBeInTheDocument();
			expect(screen.getByText("2")).toBeInTheDocument();
		});

		it("shows loading spinner when rooms are loading", () => {
			useRoomsStore.setState({
				propertyRoomsRequest: { id: "prop-1", status: "loading" },
			});

			const { container } = renderWithProviders(
				<PropertyDetailRooms propertyId="prop-1" />,
			);

			expect(container.querySelector(".animate-shimmer")).toBeInTheDocument();
		});

		it("shows error state with retry button on fetch failure", () => {
			useRoomsStore.setState({
				propertyRoomsRequest: { id: "prop-1", status: "failed" },
				fetchRoomsByPropertyId: vi.fn(),
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(
				screen.getByRole("heading", { name: /failed to load data/i }),
			).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: /try again/i }),
			).toBeInTheDocument();
		});

		it("shows multiple rooms", () => {
			useRoomsStore.setState({
				rooms: [
					mockRoom(),
					mockRoom({ id: "2", name: "Room 102" }),
					mockRoom({ id: "3", name: "Room 103" }),
				],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(screen.getByText("Room 101")).toBeInTheDocument();
			expect(screen.getByText("Room 102")).toBeInTheDocument();
			expect(screen.getByText("Room 103")).toBeInTheDocument();
		});

		it("shows empty state when no rooms exist", () => {
			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(screen.getByText(/no rooms yet/i)).toBeInTheDocument();
			expect(screen.getByText(/add your first room/i)).toBeInTheDocument();
		});

		it("only shows rooms matching the propertyId", () => {
			useRoomsStore.setState({
				rooms: [
					mockRoom(),
					mockRoom({ id: "2", propertyId: "other-prop", name: "Other Room" }),
				],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(screen.getByText("Room 101")).toBeInTheDocument();
			expect(screen.queryByText("Other Room")).not.toBeInTheDocument();
		});
	});

	describe("Occupancy", () => {
		it("does not show a vacancy badge for an occupied room", () => {
			useRoomsStore.setState({ rooms: [mockRoom()] });
			useTenantsStore.setState({
				tenants: [mockTenant()],
				tenantsStatus: "loaded",
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(screen.getByText("Room 101")).toBeInTheDocument();
			expect(screen.queryByText("Vacant")).not.toBeInTheDocument();
		});

		it("shows a vacancy badge for a room without a tenant", () => {
			useRoomsStore.setState({ rooms: [mockRoom()] });
			useTenantsStore.setState({ tenants: [], tenantsStatus: "loaded" });

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			expect(screen.getByText("Vacant")).toBeInTheDocument();
		});
	});

	describe("Interactions", () => {
		it("opens add room dialog on add button click", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			await user.click(screen.getByRole("button", { name: /add room/i }));

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("textbox", { name: /room name/i }),
			).toBeInTheDocument();
		});

		it("opens edit room dialog when edit button is clicked", async () => {
			const user = userEvent.setup();
			useRoomsStore.setState({
				rooms: [mockRoom()],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			const roomCard = screen.getByText("Room 101").closest("a")
				?.parentElement as HTMLElement;
			const kebabButton = within(roomCard).getByRole("button");
			await user.click(kebabButton);

			await user.click(screen.getByRole("button", { name: /edit/i }));

			const dialog = screen.getByRole("dialog");
			expect(within(dialog).getByDisplayValue("Room 101")).toBeInTheDocument();
		});

		it("opens delete dialog when delete button is clicked", async () => {
			const user = userEvent.setup();
			useRoomsStore.setState({
				rooms: [mockRoom()],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			const roomCard = screen.getByText("Room 101").closest("a")
				?.parentElement as HTMLElement;
			const kebabButton = within(roomCard).getByRole("button");
			await user.click(kebabButton);

			await user.click(screen.getByRole("button", { name: /delete/i }));

			expect(
				screen.getByRole("heading", { name: /delete room/i }),
			).toBeInTheDocument();
		});

		it("creates room on save in add mode", async () => {
			const createRoom = vi.fn().mockResolvedValue(undefined);
			useRoomsStore.setState({ createRoom });
			const user = userEvent.setup();

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			await user.click(screen.getByRole("button", { name: /add room/i }));

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /room name/i,
			});
			const form = within(dialog)
				.getByRole("button", { name: /add room/i })
				.closest("form");
			expect(form).not.toBeNull();

			await user.type(nameInput, "New Room");
			fireEvent.submit(form as HTMLFormElement);
			await act(async () => {});

			expect(createRoom).toHaveBeenCalledWith("prop-1", "New Room", null, null);
		});

		it("opens the upgrade dialog when createRoom rejects with RoomLimitReachedError", async () => {
			const user = userEvent.setup();
			useRoomsStore.setState({
				createRoom: vi.fn().mockRejectedValue(new RoomLimitReachedError()),
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			await user.click(screen.getByRole("button", { name: /add room/i }));

			const dialog = screen.getByRole("dialog");
			const nameInput = within(dialog).getByRole("textbox", {
				name: /room name/i,
			});
			await user.type(nameInput, "Sixth Room");

			const form = within(dialog)
				.getByRole("button", { name: /add room/i })
				.closest("form");
			expect(form).not.toBeNull();

			fireEvent.submit(form as HTMLFormElement);
			await act(async () => {});

			expect(
				screen.getByRole("heading", { name: /scan with vietqr/i }),
			).toBeInTheDocument();
		});

		it("deletes room on delete confirm", async () => {
			const deleteRoom = vi.fn().mockResolvedValue(undefined);
			useRoomsStore.setState({
				rooms: [mockRoom()],
				deleteRoom,
			});

			const user = userEvent.setup();

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			const roomCard = screen.getByText("Room 101").closest("a")
				?.parentElement as HTMLElement;
			const kebabButton = within(roomCard).getByRole("button");
			await user.click(kebabButton);

			await user.click(screen.getByRole("button", { name: /delete/i }));

			const dialog = screen.getByRole("dialog");
			const confirmButton = within(dialog).getByRole("button", {
				name: /delete room/i,
			});
			await user.click(confirmButton);

			expect(deleteRoom).toHaveBeenCalledWith("1");
		});
	});

	describe("Tour", () => {
		const startTourAtPropertyRoom = () => {
			useTourStore.setState({
				status: "active",
				stepIndex: getTourStepIndex("propertyRoom"),
			});
		};

		it("advances the tour when the Room 103 link is clicked", () => {
			startTourAtPropertyRoom();
			useRoomsStore.setState({
				rooms: [mockRoom({ id: DEMO_ROOM_IDS.room103, name: "Room 103" })],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);
			fireEvent.click(screen.getByRole("link", { name: /room 103/i }));

			expect(useTourStore.getState().stepIndex).toBe(getTourStepIndex("room"));
		});

		it("does not advance the tour when the row menu is opened", async () => {
			const user = userEvent.setup();
			startTourAtPropertyRoom();
			useRoomsStore.setState({
				rooms: [mockRoom({ id: DEMO_ROOM_IDS.room103, name: "Room 103" })],
			});

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);
			const roomCard = screen.getByText("Room 103").closest("a")
				?.parentElement as HTMLElement;
			await user.click(within(roomCard).getByRole("button"));

			expect(useTourStore.getState().stepIndex).toBe(
				getTourStepIndex("propertyRoom"),
			);
		});
	});

	describe("Bulk create", () => {
		it("shows the bulk switch in add mode", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			await user.click(screen.getByRole("button", { name: /add room/i }));

			expect(
				within(screen.getByRole("dialog")).getByRole("switch", {
					name: /create multiple rooms/i,
				}),
			).toBeInTheDocument();
		});

		it("creates the requested number of rooms on bulk submit", async () => {
			const createRooms = vi.fn().mockResolvedValue(undefined);
			useRoomsStore.setState({
				rooms: [mockRoom({ id: "4", name: "4" })],
				createRooms,
			});
			const user = userEvent.setup();

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			await user.click(screen.getByRole("button", { name: /add room/i }));

			const dialog = screen.getByRole("dialog");
			await user.click(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			);
			await user.type(
				within(dialog).getByRole("textbox", { name: /number of rooms/i }),
				"3",
			);
			expect(
				within(dialog).getByText(/rooms will be named 5 to 7/i),
			).toBeInTheDocument();

			const rentInput = within(dialog).getByRole("textbox", {
				name: /monthly rent/i,
			});
			fireEvent.change(rentInput, { target: { value: "1200" } });

			fireEvent.submit(dialog.querySelector("form") as HTMLFormElement);
			await act(async () => {});

			expect(createRooms).toHaveBeenCalledWith("prop-1", 3, 1200);
			expect(useRoomsStore.getState().createRoom).not.toHaveBeenCalled();
		});

		it("opens the upgrade dialog when bulk create rejects with RoomLimitReachedError", async () => {
			useRoomsStore.setState({
				createRooms: vi.fn().mockRejectedValue(new RoomLimitReachedError()),
			});
			const user = userEvent.setup();

			renderWithProviders(<PropertyDetailRooms propertyId="prop-1" />);

			await user.click(screen.getByRole("button", { name: /add room/i }));

			const dialog = screen.getByRole("dialog");
			await user.click(
				within(dialog).getByRole("switch", { name: /create multiple rooms/i }),
			);
			await user.type(
				within(dialog).getByRole("textbox", { name: /number of rooms/i }),
				"6",
			);

			fireEvent.submit(dialog.querySelector("form") as HTMLFormElement);
			await act(async () => {});

			expect(
				screen.getByRole("heading", { name: /scan with vietqr/i }),
			).toBeInTheDocument();
		});
	});
});
