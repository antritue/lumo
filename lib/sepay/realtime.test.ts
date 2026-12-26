import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subscribeToOrderUpdates } from "./realtime";

const mocks = vi.hoisted(() => ({
	createBrowserClient: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
	createBrowserClient: (...args: unknown[]) =>
		mocks.createBrowserClient(...args),
}));

function createChannel() {
	const channel = {
		on: vi.fn(),
		subscribe: vi.fn(),
	};
	channel.on.mockReturnValue(channel);
	channel.subscribe.mockReturnValue(channel);
	return channel;
}

describe("subscribeToOrderUpdates", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY", "anon-key");
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("subscribes to updates for one order and refetches on changes", () => {
		const channel = createChannel();
		const removeChannel = vi.fn();
		mocks.createBrowserClient.mockReturnValue({
			channel: vi.fn().mockReturnValue(channel),
			removeChannel,
		});
		const onChange = vi.fn();

		const unsubscribe = subscribeToOrderUpdates("order-1", onChange);

		expect(mocks.createBrowserClient).toHaveBeenCalledWith(
			"https://example.supabase.co",
			"anon-key",
		);
		expect(channel.on).toHaveBeenCalledWith(
			"postgres_changes",
			{
				event: "UPDATE",
				schema: "public",
				table: "orders",
				filter: "id=eq.order-1",
			},
			expect.any(Function),
		);
		expect(channel.subscribe).toHaveBeenCalledOnce();

		const onStatus = channel.subscribe.mock.calls[0][0];
		onStatus("SUBSCRIBED");
		expect(onChange).toHaveBeenCalledOnce();

		const onUpdate = channel.on.mock.calls[0][2];
		onUpdate({ new: { status: "pending" } });
		expect(onChange).toHaveBeenCalledOnce();

		onUpdate({ new: { status: "paid" } });
		expect(onChange).toHaveBeenCalledTimes(2);

		unsubscribe();
		expect(removeChannel).toHaveBeenCalledWith(channel);
	});

	it("is a no-op when Supabase browser configuration is missing", () => {
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY", "");
		const onChange = vi.fn();

		const unsubscribe = subscribeToOrderUpdates("order-1", onChange);

		expect(mocks.createBrowserClient).not.toHaveBeenCalled();
		expect(() => unsubscribe()).not.toThrow();
	});
});
