import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { renderWithProviders } from "@/test/render";
import { PropertyList } from "./property-list";
import { usePropertiesStore } from "./store";

const { mockSearchParams } = vi.hoisted(() => ({
	mockSearchParams: { current: new URLSearchParams() },
}));

vi.mock("next/navigation", () => ({
	useSearchParams: () => mockSearchParams.current,
}));

describe("PropertyList", () => {
	beforeEach(() => {
		mockSearchParams.current = new URLSearchParams();
		usePropertiesStore.setState({
			properties: [{ id: "1", name: "Test Property", userId: "test-user-id" }],
		});
		useTourStore.getState().clearStore();
		vi.restoreAllMocks();
	});

	describe("Display", () => {
		it("displays properties with add button", () => {
			usePropertiesStore.setState({
				properties: [
					{ id: "1", name: "Sunset Villa", userId: "test-user-id" },
					{ id: "2", name: "Ocean View", userId: "test-user-id" },
				],
			});

			renderWithProviders(<PropertyList />);

			expect(screen.getAllByText("Sunset Villa").length).toBeGreaterThanOrEqual(
				1,
			);
			expect(screen.getAllByText("Ocean View").length).toBeGreaterThanOrEqual(
				1,
			);
			expect(
				screen.getAllByRole("button", { name: /add property/i }).length,
			).toBeGreaterThanOrEqual(1);
		});

		it("shows the property services anchor during the property services tour step", () => {
			useTourStore.setState({
				status: "active",
				stepIndex: getTourStepIndex("propertyServices"),
			});

			renderWithProviders(<PropertyList />);

			expect(
				screen.getByRole("heading", { name: "Test Property" }),
			).toBeInTheDocument();
			expect(
				document.querySelector('[data-tour-highlight="property-services"]'),
			).toBeInTheDocument();
		});
	});

	describe("Property tabs", () => {
		it("filters all properties with search and restores the selection", async () => {
			const user = userEvent.setup();
			usePropertiesStore.setState({
				properties: Array.from({ length: 6 }, (_, i) => ({
					id: String(i),
					name: `House ${i + 1}`,
					userId: "test",
				})),
			});
			renderWithProviders(<PropertyList />);
			expect(screen.getAllByRole("tab")).toHaveLength(6);

			await user.click(
				screen.getByRole("button", { name: /search properties/i }),
			);
			const searchInput = screen.getByPlaceholderText("Search properties");
			expect(searchInput).toHaveFocus();

			await user.type(searchInput, "HOUSE 5");
			expect(screen.getAllByRole("tab")).toHaveLength(1);
			await user.click(screen.getByRole("tab"));

			await user.type(searchInput, "x");
			expect(screen.getByText("No matching properties")).toBeInTheDocument();
			await user.click(screen.getByRole("button", { name: /clear search/i }));

			expect(screen.getAllByRole("tab")).toHaveLength(6);
			expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(
				"House 5",
			);
			expect(
				screen.getByRole("button", { name: /search properties/i }),
			).toHaveFocus();
		});

		it("opens the property requested by the URL query parameter", () => {
			mockSearchParams.current = new URLSearchParams("propertyId=2");
			usePropertiesStore.setState({
				properties: [
					{ id: "1", name: "Sunset Villa", userId: "test-user-id" },
					{ id: "2", name: "Ocean View", userId: "test-user-id" },
				],
			});

			renderWithProviders(<PropertyList />);

			const tabs = screen.getAllByRole("tab");
			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
			expect(
				screen.getByRole("heading", { name: "Ocean View" }),
			).toBeInTheDocument();
		});

		it("switches the open property from its tab", async () => {
			const user = userEvent.setup();
			usePropertiesStore.setState({
				properties: [
					{ id: "1", name: "Sunset Villa", userId: "test-user-id" },
					{ id: "2", name: "Ocean View", userId: "test-user-id" },
				],
			});

			renderWithProviders(<PropertyList />);

			const tabs = screen.getAllByRole("tab");
			expect(tabs).toHaveLength(2);
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");

			await user.click(tabs[1]);

			expect(tabs[1]).toHaveAttribute("aria-selected", "true");
			expect(tabs[0]).toHaveAttribute("aria-selected", "false");
			expect(
				screen.getByRole("heading", { name: "Ocean View" }),
			).toBeInTheDocument();
			const panel = screen.getByRole("tabpanel");
			expect(tabs[1]).toHaveAttribute("aria-controls", panel.id);
			expect(panel).toHaveAttribute("aria-labelledby", tabs[1].id);
		});
	});

	describe("Adding Properties", () => {
		it("opens dialog on add click", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PropertyList />);

			await user.click(
				screen.getAllByRole("button", { name: /add property/i })[0],
			);

			expect(
				screen.getByRole("textbox", { name: /property name/i }),
			).toBeInTheDocument();
		});

		it("closes dialog when cancel is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PropertyList />);

			await user.click(
				screen.getAllByRole("button", { name: /add property/i })[0],
			);
			await user.click(screen.getByRole("button", { name: /cancel/i }));

			expect(
				screen.queryByRole("textbox", { name: /property name/i }),
			).not.toBeInTheDocument();
		});
	});

	describe("Editing Properties", () => {
		it("opens dialog with item data for editing", async () => {
			const user = userEvent.setup();
			usePropertiesStore.setState({
				properties: [{ id: "1", name: "Sunset Villa", userId: "test-user-id" }],
			});

			renderWithProviders(<PropertyList />);

			await user.click(screen.getByRole("button", { name: /edit/i }));

			const dialog = screen.getByRole("dialog");
			expect(
				within(dialog).getByRole("textbox", { name: /property name/i }),
			).toHaveValue("Sunset Villa");
			expect(
				within(dialog).getByRole("button", { name: /save/i }),
			).toBeEnabled();
		});

		it("closes dialog when cancel is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PropertyList />);

			await user.click(screen.getByRole("button", { name: /edit/i }));
			await user.click(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: /cancel/i,
				}),
			);

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		});
	});

	describe("Deleting Properties", () => {
		it("closes dialog when cancel is clicked", async () => {
			const user = userEvent.setup();
			renderWithProviders(<PropertyList />);

			await user.click(screen.getByRole("button", { name: /delete/i }));
			await user.click(
				within(screen.getByRole("dialog")).getByRole("button", {
					name: /cancel/i,
				}),
			);

			expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		});
	});
});
