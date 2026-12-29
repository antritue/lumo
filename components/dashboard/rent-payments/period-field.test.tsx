import { screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { PeriodField } from "./period-field";

type FieldProps = ComponentProps<typeof PeriodField>;

describe("PeriodField", () => {
	const mockOnChange = vi.fn();

	const defaultProps: FieldProps = {
		period: "2026-01",
		disabledMonths: [],
		isInvalid: false,
		isFixed: false,
		onChange: mockOnChange,
	};

	const renderField = (props: Partial<FieldProps> = {}) =>
		renderWithProviders(<PeriodField {...defaultProps} {...props} />);

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("Display", () => {
		it("displays the period in a month picker", () => {
			renderField();

			expect(
				screen.getByRole("combobox", { name: /payment period/i }),
			).toHaveTextContent("01-2026");
		});

		it("displays the occupied month error", () => {
			renderField({ disabledMonths: ["2026-01"], isInvalid: true });

			expect(
				screen.getByText(/already exists for this month/i),
			).toBeInTheDocument();
		});

		it("hides the occupied month error while disabled", () => {
			renderField({
				disabledMonths: ["2026-01"],
				isInvalid: true,
				disabled: true,
			});

			expect(
				screen.queryByText(/already exists for this month/i),
			).not.toBeInTheDocument();
		});

		it("displays a fixed period instead of a picker", () => {
			renderField({ isFixed: true });

			expect(
				screen.queryByRole("combobox", { name: /payment period/i }),
			).not.toBeInTheDocument();
			expect(screen.getByText("01-2026")).toBeInTheDocument();
			expect(
				screen.getByText(/recorded month can't change/i),
			).toBeInTheDocument();
		});
	});
});
