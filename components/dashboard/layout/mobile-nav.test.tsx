import { screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { MobileNav } from "./mobile-nav";
import { navItems } from "./nav-config";

// Mock next/navigation
vi.mock("next/navigation", () => ({
	usePathname: vi.fn(),
}));

describe("MobileNav", () => {
	it("renders navigation items", () => {
		vi.mocked(usePathname).mockReturnValue("/dashboard/properties");
		renderWithProviders(<MobileNav />);

		expect(screen.getByText(/properties/i)).toBeInTheDocument();
	});

	it("renders one tab per navigation item", () => {
		vi.mocked(usePathname).mockReturnValue("/dashboard/overview");
		renderWithProviders(<MobileNav />);

		expect(screen.getAllByRole("link")).toHaveLength(navItems.length);
	});

	it("falls back to the full label when an item has no short label", () => {
		vi.mocked(usePathname).mockReturnValue("/dashboard/overview");
		renderWithProviders(<MobileNav />);

		expect(screen.getByRole("link", { name: /tenants/i })).toHaveTextContent(
			/tenants/i,
		);
	});

	it("highlights active item", () => {
		vi.mocked(usePathname).mockReturnValue("/dashboard/properties");
		renderWithProviders(<MobileNav />);

		const activeLink = screen.getByRole("link", { name: /properties/i });
		expect(activeLink).toHaveClass("text-primary");
	});

	it("does not highlight inactive items", () => {
		vi.mocked(usePathname).mockReturnValue("/dashboard/other");
		renderWithProviders(<MobileNav />);

		const link = screen.getByRole("link", { name: /properties/i });
		expect(link).not.toHaveClass("text-primary");
		expect(link).toHaveClass("text-muted-foreground");
	});
});
