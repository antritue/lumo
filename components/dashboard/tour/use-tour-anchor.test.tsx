import { act, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test/render";
import { getTourStepIndex, type TourAnchorId, useTourStore } from "./store";
import { useTourAnchor } from "./use-tour-anchor";

interface AnchoredProps {
	anchor?: TourAnchorId;
	inset?: boolean;
	label?: string;
}

function Anchored({ anchor, inset, label = "Summary" }: AnchoredProps) {
	const tourAnchor = useTourAnchor<HTMLDivElement>(anchor, { inset });

	return <div {...tourAnchor.props("base")}>{label}</div>;
}

describe("useTourAnchor", () => {
	beforeEach(() => {
		useTourStore.getState().clearStore();
	});

	it("highlights itself when it matches the active step", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overview"),
		});

		renderWithProviders(<Anchored anchor="overview-summary" />);

		const anchor = screen.getByText("Summary");
		expect(anchor).toHaveAttribute("data-tour", "overview-summary");
		expect(anchor).toHaveAttribute("data-tour-highlight", "overview-summary");
		expect(anchor).toHaveClass("base", "ring-primary");
	});

	it("does not highlight when inactive or on another step", () => {
		renderWithProviders(<Anchored anchor="overview-summary" />);

		expect(screen.getByText("Summary")).not.toHaveClass("ring-primary");

		act(() => {
			useTourStore.setState({
				status: "active",
				stepIndex: getTourStepIndex("overviewStatus"),
			});
		});

		expect(screen.getByText("Summary")).not.toHaveClass("ring-primary");
	});

	it("highlights only the matching anchor when several are mounted", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("propertyServices"),
		});

		renderWithProviders(
			<>
				<Anchored anchor="overview-summary" />
				<Anchored anchor="property-services" label="Services" />
			</>,
		);

		expect(screen.getByText("Summary")).not.toHaveClass("ring-primary");
		expect(screen.getByText("Services")).toHaveClass("ring-primary");
	});

	it("highlights every anchor of a multi-anchor step", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("done"),
		});

		renderWithProviders(
			<>
				<Anchored anchor="overview-summary" />
				<Anchored anchor="overview-pending" label="Pending" />
				<Anchored anchor="overview-room-103" label="Room 103" />
			</>,
		);

		expect(screen.getByText("Summary")).not.toHaveClass("ring-primary");
		expect(screen.getByText("Pending")).toHaveClass("ring-primary");
		expect(screen.getByText("Room 103")).toHaveClass("ring-primary");
	});

	it("uses an inset ring when requested", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("done"),
		});

		renderWithProviders(
			<Anchored anchor="overview-pending" inset label="Pending" />,
		);

		expect(screen.getByText("Pending")).toHaveClass("ring-inset");
	});

	it("emits no tour markers when no anchor is supplied", () => {
		useTourStore.setState({
			status: "active",
			stepIndex: getTourStepIndex("overview"),
		});

		renderWithProviders(<Anchored />);

		const element = screen.getByText("Summary");
		expect(element).not.toHaveAttribute("data-tour");
		expect(element).not.toHaveClass("ring-primary");
	});

	it("does not emit tour markers while the tour is inactive", () => {
		renderWithProviders(<Anchored anchor="overview-summary" />);

		expect(document.querySelector("[data-tour]")).not.toBeInTheDocument();
		expect(
			document.querySelector("[data-tour-highlight]"),
		).not.toBeInTheDocument();
	});
});
