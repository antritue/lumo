import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TrackedLink } from "./tracked-link";

const track = vi.hoisted(() => vi.fn());

vi.mock("@/lib/analytics", () => ({ track }));

describe("TrackedLink", () => {
	beforeEach(() => {
		track.mockClear();
	});

	it("tracks clicks with the event data and calls onClick", async () => {
		const user = userEvent.setup();
		const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
		render(
			<TrackedLink
				href="/dashboard"
				event="cta_clicked"
				eventData={{ location: "hero" }}
				onClick={onClick}
			>
				Open dashboard
			</TrackedLink>,
		);

		await user.click(screen.getByRole("link", { name: "Open dashboard" }));

		expect(track).toHaveBeenCalledWith("cta_clicked", { location: "hero" });
		expect(onClick).toHaveBeenCalledOnce();
	});
});
