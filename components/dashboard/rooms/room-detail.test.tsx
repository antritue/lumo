import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBillingStore } from "@/components/dashboard/billing/store";
import { useRentPaymentsStore } from "@/components/dashboard/rent-payments/store";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { DEMO_ROOM_IDS } from "@/lib/constants";
import { seedDemoStores } from "@/lib/demo-seed";
import { getCurrentPeriod } from "@/lib/utils";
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
	const tourRoom: Room = { ...mockRoom, id: DEMO_ROOM_IDS.room103 };

	const seedTourRoom = () => {
		seedDemoStores("en", { reseed: true });
		const room = useRoomsStore
			.getState()
			.rooms.find((candidate) => candidate.id === DEMO_ROOM_IDS.room103);
		if (!room) throw new Error("Demo room missing");
		return room;
	};

	const startTourAt = (step: "payment" | "roomPayment") => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex(step),
		});
	};

	beforeEach(() => {
		useTourStore.getState().clearStore();
		useRentPaymentsStore.getState().clearStore();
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
			expect(screen.getByRole("dialog").className).not.toContain(
				"[&_input[data-tour-target]]:ring-primary",
			);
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

		it("auto-opens the add payment dialog on Room 103 during the tour payment step", async () => {
			startTourAt("payment");

			renderWithProviders(<RoomDetail room={tourRoom} />);

			const dialog = await screen.findByRole("dialog");
			expect(within(dialog).getByText(/payment period/i)).toBeInTheDocument();
			expect(dialog).toHaveClass("top-4");
		});

		it("closes the payment dialog when Escape is pressed during the tour payment step", async () => {
			startTourAt("payment");

			renderWithProviders(<RoomDetail room={tourRoom} />);
			const dialog = await screen.findByRole("dialog");

			fireEvent.keyDown(dialog, { key: "Escape" });

			await waitFor(() => {
				expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			});
			expect(useTourStore.getState().stepIndex).toBe(
				getTourStepIndex("payment"),
			);
		});

		it("closes the payment dialog from the close button and reopens it from Add payment", async () => {
			const user = userEvent.setup();
			startTourAt("payment");

			renderWithProviders(<RoomDetail room={tourRoom} />);
			const dialog = await screen.findByRole("dialog");

			await user.click(
				within(dialog).getByRole("button", { name: /close dialog/i }),
			);
			await waitFor(() => {
				expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			});

			await user.click(
				screen.getByRole("button", { name: /add payment record/i }),
			);
			expect(await screen.findByRole("dialog")).toBeInTheDocument();
		});

		it("closes the payment dialog from Cancel during the tour payment step", async () => {
			const user = userEvent.setup();
			startTourAt("payment");

			renderWithProviders(<RoomDetail room={tourRoom} />);
			const dialog = await screen.findByRole("dialog");

			await user.click(within(dialog).getByRole("button", { name: /cancel/i }));
			await waitFor(() => {
				expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			});
		});

		it("closes the dialog when the tour goes back from the payment step", async () => {
			startTourAt("payment");

			renderWithProviders(<RoomDetail room={tourRoom} />);
			await screen.findByRole("dialog");

			act(() => {
				useTourStore.setState({
					stepIndex: getTourStepIndex("roomPayment"),
				});
			});

			await waitFor(() => {
				expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			});
		});

		it("prefills previous readings and highlights the inputs to fill on the payment step", async () => {
			startTourAt("payment");
			const demoRoom = seedTourRoom();

			renderWithProviders(<RoomDetail room={demoRoom} />);

			const dialog = await screen.findByRole("dialog");
			await waitFor(() => {
				expect(
					within(dialog).getByLabelText("Electricity previous reading"),
				).toHaveValue("300");
				expect(
					within(dialog).getByLabelText("Water previous reading"),
				).toHaveValue("50");
			});
			const electricityCurrent = within(dialog).getByLabelText(
				"Electricity current reading",
			);
			expect(electricityCurrent).toHaveValue("");
			expect(dialog.className).toContain(
				"[&_input[data-tour-target]]:ring-primary",
			);
			expect(electricityCurrent).toHaveAttribute("data-tour-target");
			expect(
				within(dialog).getByLabelText("Water current reading"),
			).toHaveAttribute("data-tour-target");
			expect(within(dialog).getByLabelText("Parking usage")).toHaveAttribute(
				"data-tour-target",
			);
			expect(
				within(dialog).getByLabelText("Electricity previous reading"),
			).not.toHaveAttribute("data-tour-target");
		});

		it("keeps a typed reading when RoomDetail re-renders during the tour payment step", async () => {
			const user = userEvent.setup();
			startTourAt("payment");
			const demoRoom = seedTourRoom();

			const { rerender } = renderWithProviders(<RoomDetail room={demoRoom} />);

			const dialog = await screen.findByRole("dialog");
			await waitFor(() => {
				expect(
					within(dialog).getByLabelText("Electricity previous reading"),
				).toHaveValue("300");
			});
			const electricityCurrent = within(dialog).getByLabelText(
				"Electricity current reading",
			);
			await user.type(electricityCurrent, "400");
			expect(electricityCurrent).toHaveValue("400");

			rerender(<RoomDetail room={{ ...demoRoom }} />);

			await waitFor(() => {
				expect(
					within(screen.getByRole("dialog")).getByLabelText(
						"Electricity current reading",
					),
				).toHaveValue("400");
			});
		});

		it("advances to the payment step and opens the dialog when + is clicked on Room 103", async () => {
			const user = userEvent.setup();
			startTourAt("roomPayment");

			renderWithProviders(<RoomDetail room={tourRoom} />);
			await user.click(
				screen.getByRole("button", { name: /add payment record/i }),
			);

			expect(useTourStore.getState().stepIndex).toBe(
				getTourStepIndex("payment"),
			);
			const dialog = await screen.findByRole("dialog");
			expect(within(dialog).getByText(/payment period/i)).toBeInTheDocument();
		});

		it("does not reopen the add payment dialog when Room 103 already has a payment this month", async () => {
			startTourAt("payment");
			useRentPaymentsStore.setState({
				rentPayments: [
					{
						id: "payment-1",
						roomId: DEMO_ROOM_IDS.room103,
						period: getCurrentPeriod(),
						rentAmount: 1500000,
						status: "paid",
						payerTenantId: null,
						payerName: null,
					},
				],
			});
			renderWithProviders(<RoomDetail room={tourRoom} />);

			await waitFor(() => {
				expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
			});
		});

		it("advances the tour after saving the payment on Room 103", async () => {
			startTourAt("payment");

			renderWithProviders(<RoomDetail room={tourRoom} />);

			const dialog = await screen.findByRole("dialog");
			const form = within(dialog)
				.getByRole("button", { name: /save/i })
				.closest("form");
			expect(form).not.toBeNull();
			fireEvent.submit(form as HTMLFormElement);

			await waitFor(() => {
				expect(useTourStore.getState().stepIndex).toBe(
					getTourStepIndex("done"),
				);
			});
		});
	});
});
