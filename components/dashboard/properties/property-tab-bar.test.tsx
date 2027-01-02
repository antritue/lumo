import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { renderWithProviders } from "@/test/render";
import { PropertyTabBar } from "./property-tab-bar";
import type { Property } from "./types";

const properties: Property[] = [
	{ id: "1", name: "Sunset Villa", userId: "user-1" },
	{ id: "2", name: "Ocean View", userId: "user-1" },
	{ id: "3", name: "Maple Residences", userId: "user-1" },
];

const renderTabBar = (
	overrides: Partial<ComponentProps<typeof PropertyTabBar>> = {},
) => {
	const props: ComponentProps<typeof PropertyTabBar> = {
		visibleProperties: properties,
		activeProperty: properties[0],
		query: "",
		searchOpen: false,
		onQueryChange: vi.fn(),
		onSearchOpenChange: vi.fn(),
		onSelect: vi.fn(),
		onAdd: vi.fn(),
		...overrides,
	};
	renderWithProviders(<PropertyTabBar {...props} />);
	return props;
};

describe("PropertyTabBar", () => {
	describe("Display", () => {
		it("renders tabs and marks the active property", () => {
			renderTabBar();

			const tabs = screen.getAllByRole("tab");
			expect(tabs).toHaveLength(3);
			expect(tabs[0]).toHaveTextContent("Sunset Villa");
			expect(tabs[0]).toHaveAttribute("aria-selected", "true");
			expect(tabs[0]).toHaveAttribute("tabindex", "0");
			expect(tabs[1]).toHaveAttribute("aria-selected", "false");
			expect(tabs[1]).toHaveAttribute("tabindex", "-1");
		});
	});

	describe("Search", () => {
		it("opens the search input from the search button", async () => {
			const user = userEvent.setup();
			const props = renderTabBar();

			await user.click(
				screen.getByRole("button", { name: "Search properties" }),
			);

			expect(props.onSearchOpenChange).toHaveBeenCalledWith(true);
		});

		it("focuses the search input and reports query changes", () => {
			const props = renderTabBar({ searchOpen: true });
			const input = screen.getByPlaceholderText("Search properties");

			expect(input).toHaveFocus();
			fireEvent.change(input, { target: { value: "Ocean" } });
			expect(props.onQueryChange).toHaveBeenCalledWith("Ocean");
		});

		it("closes and clears the search when Escape is pressed", async () => {
			const user = userEvent.setup();
			const props = renderTabBar({ searchOpen: true, query: "Ocean" });

			await user.keyboard("{Escape}");

			expect(props.onSearchOpenChange).toHaveBeenCalledWith(false);
			expect(props.onQueryChange).toHaveBeenCalledWith("");
		});

		it("closes and clears the search from the close button", async () => {
			const user = userEvent.setup();
			const props = renderTabBar({ searchOpen: true, query: "Ocean" });

			await user.click(screen.getByRole("button", { name: "Close search" }));

			expect(props.onSearchOpenChange).toHaveBeenCalledWith(false);
			expect(props.onQueryChange).toHaveBeenCalledWith("");
		});
	});

	describe("Interactions", () => {
		it("selects a property when its tab is clicked", async () => {
			const user = userEvent.setup();
			const props = renderTabBar();

			await user.click(screen.getByRole("tab", { name: "Ocean View" }));

			expect(props.onSelect).toHaveBeenCalledWith(properties[1]);
		});

		it("calls onAdd when the add button is clicked", async () => {
			const user = userEvent.setup();
			const props = renderTabBar();

			await user.click(screen.getByRole("button", { name: "Add property" }));

			expect(props.onAdd).toHaveBeenCalledTimes(1);
		});

		it("moves selection and focus with arrow, Home, and End keys", async () => {
			const user = userEvent.setup();
			const props = renderTabBar();
			const tabs = screen.getAllByRole("tab");

			tabs[0].focus();
			await user.keyboard("{ArrowRight}");
			expect(props.onSelect).toHaveBeenLastCalledWith(properties[1]);
			expect(tabs[1]).toHaveFocus();

			await user.keyboard("{ArrowLeft}");
			expect(props.onSelect).toHaveBeenLastCalledWith(properties[0]);
			expect(tabs[0]).toHaveFocus();

			await user.keyboard("{End}");
			expect(props.onSelect).toHaveBeenLastCalledWith(properties[2]);
			expect(tabs[2]).toHaveFocus();

			await user.keyboard("{Home}");
			expect(props.onSelect).toHaveBeenLastCalledWith(properties[0]);
			expect(tabs[0]).toHaveFocus();
		});
	});

	describe("Overflow", () => {
		it("shows scroll arrows when tabs overflow and scrolls on click", async () => {
			const user = userEvent.setup();
			const manyProperties: Property[] = Array.from({ length: 6 }, (_, i) => ({
				id: String(i),
				name: `House ${i + 1}`,
				userId: "user-1",
			}));
			renderTabBar({
				visibleProperties: manyProperties,
				activeProperty: manyProperties[0],
			});
			expect(
				screen.queryByRole("button", { name: "Scroll properties right" }),
			).not.toBeInTheDocument();

			const tabList = screen.getByRole("tablist");
			let scrollLeft = 0;
			const scrollBy = vi.fn(({ left }: { left: number }) => {
				scrollLeft += left;
				tabList.dispatchEvent(new Event("scroll"));
			});
			Object.defineProperties(tabList, {
				clientWidth: { value: 200, configurable: true },
				scrollWidth: { value: 300, configurable: true },
				scrollLeft: {
					get: () => scrollLeft,
					set: (value: number) => {
						scrollLeft = value;
					},
					configurable: true,
				},
				scrollBy: { value: scrollBy, configurable: true },
			});
			act(() => {
				tabList.dispatchEvent(new Event("scroll"));
			});

			const scrollRightButton = screen.getByRole("button", {
				name: "Scroll properties right",
			});
			expect(
				screen.queryByRole("button", { name: "Scroll properties left" }),
			).not.toBeInTheDocument();

			await user.click(scrollRightButton);

			expect(scrollBy).toHaveBeenCalledWith({ left: 140, behavior: "smooth" });
			const scrollLeftButton = screen.getByRole("button", {
				name: "Scroll properties left",
			});
			expect(
				screen.queryByRole("button", { name: "Scroll properties right" }),
			).not.toBeInTheDocument();

			await user.click(scrollLeftButton);

			expect(scrollBy).toHaveBeenLastCalledWith({
				left: -140,
				behavior: "smooth",
			});
			expect(
				screen.getByRole("button", { name: "Scroll properties right" }),
			).toBeInTheDocument();
		});
	});

	describe("Tour", () => {
		beforeEach(() => {
			useTourStore.getState().clearStore();
		});

		it("highlights the tab bar during the property tabs step", () => {
			useTourStore.setState({
				status: "active",
				stepIndex: getTourStepIndex("propertyTabs"),
			});

			renderTabBar();

			expect(
				document.querySelector('[data-tour-highlight="property-tabs"]'),
			).toBeInTheDocument();
		});
	});
});
