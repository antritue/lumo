import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { AppHeader } from "./header";

// Mock next/navigation
vi.mock("next/navigation", () => ({
	usePathname: vi.fn(() => "/dashboard"),
	useRouter: vi.fn(() => ({
		push: vi.fn(),
		replace: vi.fn(),
		refresh: vi.fn(),
	})),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/supabase", () => ({
	supabase: {},
}));
vi.mock("@/components/dashboard/auth/use-auth", () => ({
	useAuth: () => mockUseAuth(),
}));

describe("AppHeader", () => {
	it("renders logo and sign in button when signed out", () => {
		mockUseAuth.mockReturnValue({
			user: null,
			loading: false,
			signInWithGoogle: vi.fn(),
			signOut: vi.fn(),
		});

		renderWithProviders(<AppHeader />);

		expect(screen.getByRole("link", { name: /lumo/i })).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /sign in/i }),
		).toBeInTheDocument();
	});

	it("renders sign out button when signed in", () => {
		mockUseAuth.mockReturnValue({
			user: { email: "test@example.com" },
			loading: false,
			signInWithGoogle: vi.fn(),
			signOut: vi.fn(),
		});

		renderWithProviders(<AppHeader />);

		expect(
			screen.getByRole("button", { name: /sign out/i }),
		).toBeInTheDocument();
	});

	it("renders mobile menu button", () => {
		mockUseAuth.mockReturnValue({
			user: null,
			loading: false,
			signInWithGoogle: vi.fn(),
			signOut: vi.fn(),
		});

		renderWithProviders(<AppHeader />);

		// The menu button is hidden on desktop but exists in DOM
		expect(
			screen.getByRole("button", { name: /open menu/i }),
		).toBeInTheDocument();
	});

	it("shows an error dialog when sign-in fails", async () => {
		const user = userEvent.setup();
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		mockUseAuth.mockReturnValue({
			user: null,
			loading: false,
			signInWithGoogle: vi.fn().mockRejectedValue(new Error("auth failed")),
			signOut: vi.fn(),
		});

		renderWithProviders(<AppHeader />);
		await user.click(screen.getByRole("button", { name: /sign in/i }));

		expect(
			screen.getByRole("heading", { name: /auth failed/i }),
		).toBeInTheDocument();
		consoleSpy.mockRestore();
	});
});
