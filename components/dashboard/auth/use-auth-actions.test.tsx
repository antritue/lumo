import { act, renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/en.json";
import { useAuthActions } from "./use-auth-actions";

const mockSignInWithGoogle = vi.fn();
const mockSignOut = vi.fn();
const mockErrorConsole = () =>
	vi.spyOn(console, "error").mockImplementation(() => {});

vi.mock("./use-auth", () => ({
	useAuth: () => ({
		signInWithGoogle: mockSignInWithGoogle,
		signOut: mockSignOut,
	}),
}));

function wrapper({ children }: { children: ReactNode }) {
	return (
		<NextIntlClientProvider locale="en" messages={messages}>
			{children}
		</NextIntlClientProvider>
	);
}

describe("useAuthActions", () => {
	beforeEach(() => {
		mockSignInWithGoogle.mockReset();
		mockSignOut.mockReset();
	});

	it("calls Google sign-in", async () => {
		mockSignInWithGoogle.mockResolvedValue(undefined);
		const { result } = renderHook(() => useAuthActions(), { wrapper });

		await act(() => result.current.signIn());

		expect(mockSignInWithGoogle).toHaveBeenCalledOnce();
	});

	it("calls sign-out", async () => {
		mockSignOut.mockResolvedValue(undefined);
		const { result } = renderHook(() => useAuthActions(), { wrapper });

		await act(() => result.current.signOut());

		expect(mockSignOut).toHaveBeenCalledOnce();
	});

	it("opens the error dialog with localized copy when sign-in fails", async () => {
		const consoleSpy = mockErrorConsole();
		mockSignInWithGoogle.mockRejectedValue(new Error("auth failed"));
		const { result } = renderHook(() => useAuthActions(), { wrapper });

		await act(() => result.current.signIn());

		expect(result.current.errorDialog).toMatchObject({
			open: true,
			title: "Auth failed",
			description:
				"Something went wrong during authentication. Please try again",
		});

		act(() => result.current.errorDialog.onOpenChange(false));
		expect(result.current.errorDialog.open).toBe(false);
		consoleSpy.mockRestore();
	});

	it("opens the error dialog when sign-out fails", async () => {
		const consoleSpy = mockErrorConsole();
		mockSignOut.mockRejectedValue(new Error("sign out failed"));
		const { result } = renderHook(() => useAuthActions(), { wrapper });

		await act(() => result.current.signOut());

		expect(result.current.errorDialog.open).toBe(true);
		consoleSpy.mockRestore();
	});
});
