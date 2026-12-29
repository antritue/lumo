import type { User } from "@supabase/supabase-js";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { renderWithProviders } from "@/test/render";
import { FeedbackDialog } from "./feedback-dialog";

const mockFetch = vi.fn();
global.fetch = mockFetch;

function FeedbackHarness() {
	const [open, setOpen] = useState(true);
	return (
		<>
			<button type="button" onClick={() => setOpen(true)}>
				Open feedback
			</button>
			<FeedbackDialog open={open} onOpenChange={setOpen} />
		</>
	);
}

describe("FeedbackDialog", () => {
	beforeEach(() => {
		useAuthStore.setState({ user: null, loading: false });
		vi.clearAllMocks();
	});

	it("pre-fills name and email when user is authenticated", () => {
		useAuthStore.setState({
			user: {
				id: "user-1",
				email: "john@example.com",
				user_metadata: { full_name: "John Doe" },
				app_metadata: {},
				aud: "authenticated",
				created_at: "2024-01-01T00:00:00Z",
			} as User,
		});

		renderWithProviders(<FeedbackDialog open onOpenChange={vi.fn()} />);

		expect(screen.getByDisplayValue("John Doe")).toBeInTheDocument();
		expect(screen.getByDisplayValue("john@example.com")).toBeInTheDocument();
	});

	it("blocks an invalid email before submitting", async () => {
		const user = userEvent.setup();

		renderWithProviders(<FeedbackDialog open onOpenChange={vi.fn()} />);

		await user.type(screen.getByLabelText(/name/i), "John");
		await user.type(screen.getByLabelText(/email/i), "not-an-email");
		await user.type(screen.getByLabelText(/message/i), "Test feedback");

		expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /send feedback/i }),
		).toBeDisabled();
		expect(mockFetch).not.toHaveBeenCalled();
	});

	it("shows error dialog when API returns non-ok response", async () => {
		const user = userEvent.setup();
		mockFetch.mockResolvedValue({ ok: false });

		renderWithProviders(<FeedbackDialog open onOpenChange={vi.fn()} />);

		await user.type(screen.getByLabelText(/name/i), "John");
		await user.type(screen.getByLabelText(/email/i), "john@test.com");
		await user.type(screen.getByLabelText(/message/i), "Test feedback");
		await user.click(screen.getByRole("button", { name: /send feedback/i }));

		await waitFor(() => {
			expect(
				screen.getByRole("heading", { name: /failed to send feedback/i }),
			).toBeInTheDocument();
		});
	});

	it("shows the thank-you state in place of the form on successful submission", async () => {
		const user = userEvent.setup();
		mockFetch.mockResolvedValue({ ok: true });

		renderWithProviders(<FeedbackDialog open onOpenChange={vi.fn()} />);

		await user.type(screen.getByLabelText(/name/i), "John");
		await user.type(screen.getByLabelText(/email/i), "john@test.com");
		await user.type(screen.getByLabelText(/message/i), "Great app!");
		await user.click(screen.getByRole("button", { name: /send feedback/i }));

		await waitFor(() => {
			expect(
				screen.getByRole("heading", { name: /thank you/i }),
			).toBeInTheDocument();
		});
		expect(screen.queryByLabelText(/message/i)).not.toBeInTheDocument();
	});

	it("calls fetch with correct payload on submit", async () => {
		const user = userEvent.setup();
		mockFetch.mockResolvedValue({ ok: true });

		renderWithProviders(<FeedbackDialog open onOpenChange={vi.fn()} />);

		await user.type(screen.getByLabelText(/name/i), "Jane");
		await user.type(screen.getByLabelText(/email/i), "jane@test.com");
		await user.click(screen.getByRole("radio", { name: /feature request/i }));
		await user.type(screen.getByLabelText(/message/i), "Would love dark mode");
		await user.click(screen.getByRole("button", { name: /send feedback/i }));

		await waitFor(() => {
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/feedback",
				expect.objectContaining({
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						name: "Jane",
						email: "jane@test.com",
						type: "feature",
						message: "Would love dark mode",
					}),
					credentials: "include",
				}),
			);
		});
	});

	it("dismisses the success state and resets the form when reopened", async () => {
		const user = userEvent.setup();
		mockFetch.mockResolvedValue({ ok: true });

		renderWithProviders(<FeedbackHarness />);

		await user.type(screen.getByLabelText(/name/i), "John");
		await user.type(screen.getByLabelText(/email/i), "john@test.com");
		await user.type(screen.getByLabelText(/message/i), "Test");
		await user.click(screen.getByRole("button", { name: /send feedback/i }));

		await waitFor(() => {
			expect(
				screen.getByRole("heading", { name: /thank you/i }),
			).toBeInTheDocument();
		});

		const successDialog = screen.getByRole("dialog", { name: "Thank you!" });
		await user.click(
			within(successDialog).getByRole("button", { name: "Close" }),
		);
		expect(
			screen.queryByRole("heading", { name: /thank you/i }),
		).not.toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Open feedback" }));
		expect(screen.getByLabelText(/message/i)).toHaveValue("");
	});

	it("resets the form when the dialog is closed", async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();

		renderWithProviders(<FeedbackDialog open onOpenChange={onOpenChange} />);

		await user.type(screen.getByLabelText(/name/i), "John");
		await user.type(screen.getByLabelText(/message/i), "Draft");

		await user.keyboard("{Escape}");

		expect(onOpenChange).toHaveBeenCalledWith(false);
		expect(screen.getByLabelText(/name/i)).toHaveValue("");
		expect(screen.getByLabelText(/message/i)).toHaveValue("");
	});
});
