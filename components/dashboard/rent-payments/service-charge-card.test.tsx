import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { ServiceChargeCard } from "./service-charge-card";
import type { ServiceCharge } from "./types";

const flatCharge: ServiceCharge = {
	serviceId: "svc-flat",
	serviceName: "Internet",
	pricingType: "flat",
	unitLabel: null,
	unitPrice: null,
	flatAmount: 500,
	usage: null,
	total: 500,
};

const variableCharge: ServiceCharge = {
	serviceId: "svc-variable",
	serviceName: "Water",
	pricingType: "variable",
	unitLabel: "m3",
	unitPrice: 25,
	flatAmount: null,
	usage: 12,
	total: 300,
};

const meteredCharge: ServiceCharge = {
	serviceId: "svc-metered",
	serviceName: "Electricity",
	pricingType: "variable",
	unitLabel: "kWh",
	unitPrice: 3500,
	flatAmount: null,
	usage: 100,
	isMetered: true,
	previousReading: 1000,
	currentReading: 1100,
	total: 350000,
};

function renderCard(
	charge: ServiceCharge,
	readingErrorKey: "readingRequired" | "readingInvalid" | null = null,
) {
	const onChange = vi.fn();

	renderWithProviders(
		<ServiceChargeCard
			charge={charge}
			readingErrorKey={readingErrorKey}
			onChange={onChange}
		/>,
	);

	return { onChange };
}

describe("ServiceChargeCard", () => {
	it("renders a flat charge with its amount input", () => {
		const { onChange } = renderCard(flatCharge);

		expect(screen.getByText("Internet")).toBeInTheDocument();
		expect(screen.getByText("Flat")).toBeInTheDocument();
		expect(screen.getByText("500₫")).toBeInTheDocument();

		const input = screen.getByLabelText("Internet flat amount");
		expect(input).toHaveValue("500");

		fireEvent.change(input, { target: { value: "750" } });
		expect(onChange).toHaveBeenCalledWith("flatAmount", "750");
	});

	it("renders a variable charge with its usage input", () => {
		const { onChange } = renderCard(variableCharge);

		expect(screen.getByText("Water")).toBeInTheDocument();
		expect(screen.getByText("Usage (m3)")).toBeInTheDocument();

		const input = screen.getByLabelText("Water usage");
		expect(input).toHaveValue("12");

		fireEvent.change(input, { target: { value: "20" } });
		expect(onChange).toHaveBeenCalledWith("usage", "20");
	});

	it("renders a metered charge with previous and current reading inputs", () => {
		const { onChange } = renderCard(meteredCharge);

		expect(screen.getByText(/Usage: 100 kWh/)).toBeInTheDocument();

		const previous = screen.getByLabelText("Electricity previous reading");
		const current = screen.getByLabelText("Electricity current reading");
		expect(previous).toHaveValue("1000");
		expect(current).toHaveValue("1100");

		fireEvent.change(previous, { target: { value: "1050" } });
		expect(onChange).toHaveBeenCalledWith("previousReading", "1050");

		fireEvent.change(current, { target: { value: "12a.3" } });
		expect(onChange).toHaveBeenCalledWith("currentReading", "12.3");
	});

	it("reveals the required-reading error after the input loses focus", () => {
		renderCard(meteredCharge, "readingRequired");

		const previous = screen.getByLabelText("Electricity previous reading");
		expect(
			screen.queryByText("Both readings are required"),
		).not.toBeInTheDocument();

		fireEvent.focus(previous);
		expect(
			screen.queryByText("Both readings are required"),
		).not.toBeInTheDocument();

		fireEvent.blur(previous);
		expect(screen.getByText("Both readings are required")).toBeInTheDocument();
		expect(previous).toHaveAttribute("aria-invalid", "true");
		expect(previous).toHaveAttribute(
			"aria-describedby",
			"reading-error-svc-metered",
		);
		expect(previous.className).toContain("border-destructive");
	});

	it("reveals the lower-reading error after the input loses focus", () => {
		renderCard(meteredCharge, "readingInvalid");

		const current = screen.getByLabelText("Electricity current reading");
		fireEvent.focus(current);
		fireEvent.blur(current);

		expect(
			screen.getByText("Current reading is lower than previous"),
		).toBeInTheDocument();
	});

	it("marks only the current reading as a tour target", () => {
		renderCard(meteredCharge);

		expect(
			screen.getByLabelText("Electricity current reading"),
		).toHaveAttribute("data-tour-target");
		expect(
			screen.getByLabelText("Electricity previous reading"),
		).not.toHaveAttribute("data-tour-target");
	});

	it("marks the usage input of counted charges as a tour target", () => {
		renderCard(variableCharge);

		expect(screen.getByLabelText("Water usage")).toHaveAttribute(
			"data-tour-target",
		);
	});

	it("does not mark the flat amount as a tour target", () => {
		renderCard(flatCharge);

		expect(screen.getByLabelText("Internet flat amount")).not.toHaveAttribute(
			"data-tour-target",
		);
	});

	it("does not show reading errors when there is no error key", () => {
		renderCard(meteredCharge);

		const previous = screen.getByLabelText("Electricity previous reading");
		fireEvent.focus(previous);
		fireEvent.blur(previous);

		expect(
			screen.queryByText("Both readings are required"),
		).not.toBeInTheDocument();
		expect(
			screen.queryByText("Current reading is lower than previous"),
		).not.toBeInTheDocument();
		expect(previous).toHaveAttribute("aria-invalid", "false");
	});
});
