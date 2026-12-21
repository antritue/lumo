import { beforeEach, describe, expect, it, vi } from "vitest";
import { FREE_ROOM_LIMIT } from "@/lib/constants";
import {
	getRoomLimit,
	getUserEntitlement,
	isPaid,
	isRoomPaymentLocked,
	type UserEntitlement,
} from "./entitlement";

const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockMaybeSingle = vi.fn();
const mockFrom = vi.fn();
const mockSupabase = { from: mockFrom } as never;

// isRoomPaymentLocked rooms chain: order -> order -> limit
const mockRoomOrder = vi.fn();
const mockRoomLimit = vi.fn();

describe("isPaid", () => {
	it("returns false when there is no entitlement", () => {
		expect(isPaid(null)).toBe(false);
	});

	it("returns true for an active subscription within its paid period", () => {
		const future = new Date(Date.now() + 86_400_000).toISOString();
		expect(isPaid(entitlement({ currentPeriodEnd: future }))).toBe(true);
	});

	it("returns true for a yearly subscription within its paid period", () => {
		const future = new Date(Date.now() + 86_400_000).toISOString();
		expect(
			isPaid(entitlement({ tier: "yearly", currentPeriodEnd: future })),
		).toBe(true);
	});

	it("returns false for a subscription past its paid period", () => {
		const past = new Date(Date.now() - 86_400_000).toISOString();
		expect(isPaid(entitlement({ currentPeriodEnd: past }))).toBe(false);
	});

	it("returns false when a subscription has no period end", () => {
		expect(isPaid(entitlement({ currentPeriodEnd: null }))).toBe(false);
	});
});

describe("getRoomLimit", () => {
	it("returns null (unlimited) for a paid entitlement", () => {
		expect(getRoomLimit(entitlement())).toBeNull();
	});

	it("returns the free room limit for a free user", () => {
		expect(getRoomLimit(null)).toBe(FREE_ROOM_LIMIT);
	});

	it("returns the free room limit for a lapsed subscription", () => {
		const past = new Date(Date.now() - 86_400_000).toISOString();
		expect(getRoomLimit(entitlement({ currentPeriodEnd: past }))).toBe(
			FREE_ROOM_LIMIT,
		);
	});
});

describe("getUserEntitlement", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockFrom.mockReturnValue({ select: mockSelect });
		mockSelect.mockReturnValue({ eq: mockEq });
		mockEq.mockReturnValue({ maybeSingle: mockMaybeSingle });
	});

	it("returns null when there is no entitlement row", async () => {
		mockMaybeSingle.mockResolvedValue({ data: null, error: null });
		const result = await getUserEntitlement("user-1", mockSupabase);
		expect(result).toBeNull();
		expect(mockFrom).toHaveBeenCalledWith("user_entitlements");
		expect(mockEq).toHaveBeenCalledWith("user_id", "user-1");
	});

	it("throws when the query errors", async () => {
		mockMaybeSingle.mockResolvedValue({ data: null, error: new Error("boom") });
		await expect(getUserEntitlement("user-1", mockSupabase)).rejects.toThrow(
			"boom",
		);
	});

	it("maps the row to camelCase", async () => {
		mockMaybeSingle.mockResolvedValue({
			data: {
				id: "ent-1",
				user_id: "user-1",
				tier: "quarterly",
				current_period_end: "2030-01-01T00:00:00.000Z",
			},
			error: null,
		});
		const result = await getUserEntitlement("user-1", mockSupabase);
		expect(result).toEqual({
			id: "ent-1",
			userId: "user-1",
			tier: "quarterly",
			currentPeriodEnd: "2030-01-01T00:00:00.000Z",
		});
	});
});

describe("isRoomPaymentLocked", () => {
	// The rooms query only reads the free plan's rooms.
	const queriedRooms = Array.from({ length: FREE_ROOM_LIMIT }, (_, index) => ({
		id: `room-${index + 1}`,
	}));
	const lastAllowedRoom = `room-${FREE_ROOM_LIMIT}`;
	const firstLockedRoom = `room-${FREE_ROOM_LIMIT + 1}`;

	beforeEach(() => {
		vi.clearAllMocks();
		mockFrom.mockReturnValue({ select: mockSelect });
		mockSelect.mockReturnValue({ eq: mockEq });
		// Both order() calls use the same chain; the second exposes limit().
		mockEq.mockReturnValue({ order: mockRoomOrder });
		mockRoomOrder.mockReturnValue({
			order: mockRoomOrder,
			limit: mockRoomLimit,
		});
		mockRoomLimit.mockResolvedValue({ data: queriedRooms, error: null });
	});

	it("never locks a paid user, nor reads their rooms", async () => {
		await expect(
			isRoomPaymentLocked(
				entitlement(),
				"user-1",
				firstLockedRoom,
				mockSupabase,
			),
		).resolves.toBe(false);
		expect(mockFrom).not.toHaveBeenCalled();
	});

	it("allows the last room inside the free limit", async () => {
		await expect(
			isRoomPaymentLocked(null, "user-1", lastAllowedRoom, mockSupabase),
		).resolves.toBe(false);
	});

	it("locks the first room past the free limit", async () => {
		await expect(
			isRoomPaymentLocked(null, "user-1", firstLockedRoom, mockSupabase),
		).resolves.toBe(true);
	});

	it("throws when the room query fails", async () => {
		mockRoomLimit.mockResolvedValue({
			data: null,
			error: new Error("boom"),
		});

		await expect(
			isRoomPaymentLocked(null, "user-1", firstLockedRoom, mockSupabase),
		).rejects.toThrow("boom");
	});
});

function entitlement(
	overrides: Partial<UserEntitlement> = {},
): UserEntitlement {
	return {
		id: "ent-1",
		userId: "user-1",
		tier: "quarterly",
		currentPeriodEnd: new Date(Date.now() + 86_400_000).toISOString(),
		...overrides,
	};
}
