import { fireEvent, screen } from "@testing-library/react";
import { Home } from "lucide-react";
import { beforeEach, describe, expect, it } from "vitest";
import {
	getTourStepIndex,
	useTourStore,
} from "@/components/dashboard/tour/store";
import { renderWithProviders } from "@/test/render";
import type { NavItem } from "./nav-config";
import { NavLink } from "./nav-link";

const propertiesItem: NavItem = {
	href: "/dashboard/properties",
	icon: Home,
	labelKey: "properties",
	tourAnchor: "nav-properties",
};

const overviewItem: NavItem = {
	href: "/dashboard/overview",
	icon: Home,
	labelKey: "overview",
};

describe("NavLink", () => {
	beforeEach(() => {
		useTourStore.getState().clearStore();
	});

	it("advances the tour when Properties is clicked during the overview nav step", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overviewNav"),
		});

		renderWithProviders(
			<NavLink item={propertiesItem} className="link">
				Properties
			</NavLink>,
		);

		fireEvent.click(screen.getByRole("link", { name: /properties/i }));

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("propertyTabs"),
		);
	});

	it("does not advance when another navigation item is clicked", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overviewNav"),
		});

		renderWithProviders(
			<NavLink item={overviewItem} className="link">
				Overview
			</NavLink>,
		);

		fireEvent.click(screen.getByRole("link", { name: /overview/i }));

		expect(useTourStore.getState().stepIndex).toBe(
			getTourStepIndex("overviewNav"),
		);
	});

	it("renders the link directly when the tour is inactive", () => {
		const { container } = renderWithProviders(
			<NavLink item={propertiesItem} className="link">
				Properties
			</NavLink>,
		);

		expect(container.firstElementChild).toBe(
			screen.getByRole("link", { name: /properties/i }),
		);
	});
});
