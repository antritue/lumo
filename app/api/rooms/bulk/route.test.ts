import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BulkRoomInput } from "@/lib/validations/room";
import { createRooms } from "./route";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();

// Property chain: select -> eq -> eq -> single
const mockPropertySelect = vi.fn();
const mockPropertyEq = vi.fn();
const mockPropertyEq2 = vi.fn();
const mockPropertySingle = vi.fn();

// Entitlement chain: select -> eq -> maybeSingle
const mockEntitlementSelect = vi.fn();
const mockEntitlementEq = vi.fn();
const mockEntitlementMaybeSingle = vi.fn();

// Rooms chain: select -> eq (names) and insert -> select
const mockRoomsSelect = vi.fn();
const mockRoomsEq = vi.fn();
const mockInsert = vi.fn();
const mockInsertSelect = vi.fn();

vi.mock("@/lib/supabase-server", () => ({
	createSupabaseServerClient: vi.fn(() => ({
		auth: {
			getUser: mockGetUser,
		},
		from: mockFrom,
	})),
}));

const PROPERTY_ID = "550e8400-e29b-41d4-a716-446655440000";

describe("POST /api/rooms/bulk", () => {
	beforeEach(() => {
		vi.clearAllMocks();

		mockPropertySelect.mockReturnValue({ eq: mockPropertyEq });
		mockPropertyEq.mockReturnValue({ eq: mockPropertyEq2 });
		mockPropertyEq2.mockReturnValue({ single: mockPropertySingle });

		mockEntitlementSelect.mockReturnValue({ eq: mockEntitlementEq });
		mockEntitlementEq.mockReturnValue({
			maybeSingle: mockEntitlementMaybeSingle,
		});
		mockEntitlementMaybeSingle.mockResolvedValue({ data: null, error: null });

		mockRoomsSelect.mockReturnValue({ eq: mockRoomsEq });
		mockRoomsEq.mockResolvedValue({ data: [], error: null });

		mockInsert.mockReturnValue({ select: mockInsertSelect });
		mockInsertSelect.mockResolvedValue({ data: [], error: null });

		mockFrom.mockImplementation((table: string) => {
			if (table === "properties") {
				return { select: mockPropertySelect };
			}
			if (table === "user_entitlements") {
				return { select: mockEntitlementSelect };
			}
			return { select: mockRoomsSelect, insert: mockInsert };
		});
	});

	const createRequest = (
		body: Partial<BulkRoomInput> | Record<string, unknown>,
	) => {
		return new NextRequest("http://localhost:3000/api/rooms/bulk", {
			method: "POST",
			body: JSON.stringify(body),
		});
	};

	const mockAuthenticatedUser = () => {
		mockGetUser.mockResolvedValue({
			data: { user: { id: "test-user-id" } },
		});
	};

	const mockUnauthenticated = () => {
		mockGetUser.mockResolvedValue({
			data: { user: null },
		});
	};

	const mockPropertyExists = () => {
		mockPropertySingle.mockResolvedValue({
			data: { id: PROPERTY_ID },
			error: null,
		});
	};

	const mockPropertyMissing = () => {
		mockPropertySingle.mockResolvedValue({
			data: null,
			error: { code: "PGRST116" },
		});
	};

	const mockNoEntitlement = () => {
		mockEntitlementMaybeSingle.mockResolvedValue({ data: null, error: null });
	};

	const mockPaidEntitlement = () => {
		mockEntitlementMaybeSingle.mockResolvedValue({
			data: {
				id: "ent-1",
				user_id: "test-user-id",
				polar_customer_id: "cust-1",
				tier: "lifetime",
				status: "active",
				current_period_end: null,
			},
			error: null,
		});
	};

	const mockExistingRooms = (
		rooms: { name: string; property_id: string }[],
	) => {
		mockRoomsEq.mockResolvedValue({ data: rooms, error: null });
	};

	const validBody = {
		propertyId: PROPERTY_ID,
		count: 2,
		monthlyRent: 500,
	};

	it("should return 201 with the created rooms and continue after the highest number", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockNoEntitlement();
		mockExistingRooms([
			{ name: "7", property_id: PROPERTY_ID },
			{ name: "Room 101", property_id: PROPERTY_ID },
			{ name: "9", property_id: "other-property" },
		]);
		mockInsertSelect.mockResolvedValue({
			data: [
				{
					id: "new-1",
					name: "8",
					property_id: PROPERTY_ID,
					user_id: "test-user-id",
					monthly_rent: 500,
					notes: null,
				},
				{
					id: "new-2",
					name: "9",
					property_id: PROPERTY_ID,
					user_id: "test-user-id",
					monthly_rent: 500,
					notes: null,
				},
			],
			error: null,
		});

		const res = await createRooms(createRequest(validBody));
		const data = await res.json();

		expect(res.status).toBe(201);
		expect(data).toEqual([
			{
				id: "new-1",
				name: "8",
				propertyId: PROPERTY_ID,
				userId: "test-user-id",
				monthlyRent: 500,
				notes: null,
			},
			{
				id: "new-2",
				name: "9",
				propertyId: PROPERTY_ID,
				userId: "test-user-id",
				monthlyRent: 500,
				notes: null,
			},
		]);
		expect(mockInsert).toHaveBeenCalledWith([
			{
				name: "8",
				property_id: PROPERTY_ID,
				user_id: "test-user-id",
				monthly_rent: 500,
			},
			{
				name: "9",
				property_id: PROPERTY_ID,
				user_id: "test-user-id",
				monthly_rent: 500,
			},
		]);
	});

	it("should create rooms without rent when monthlyRent is omitted", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockNoEntitlement();

		const res = await createRooms(
			createRequest({ propertyId: PROPERTY_ID, count: 1 }),
		);

		expect(res.status).toBe(201);
		expect(mockInsert).toHaveBeenCalledWith([
			{
				name: "1",
				property_id: PROPERTY_ID,
				user_id: "test-user-id",
				monthly_rent: null,
			},
		]);
	});

	it("should return 403 with ROOM_LIMIT_REACHED when the batch exceeds the free cap", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockNoEntitlement();
		mockExistingRooms(
			Array.from({ length: 9 }, (_, index) => ({
				name: String(index + 1),
				property_id: PROPERTY_ID,
			})),
		);

		const res = await createRooms(createRequest(validBody));
		const data = await res.json();

		expect(res.status).toBe(403);
		expect(data.error).toBe("ROOM_LIMIT_REACHED");
		expect(mockInsert).not.toHaveBeenCalled();
	});

	it("should allow a batch that exactly fills the free cap", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockNoEntitlement();
		mockExistingRooms(
			Array.from({ length: 8 }, (_, index) => ({
				name: String(index + 1),
				property_id: PROPERTY_ID,
			})),
		);

		const res = await createRooms(createRequest(validBody));

		expect(res.status).toBe(201);
		expect(mockInsert).toHaveBeenCalled();
	});

	it("should return 201 when a paid user exceeds the free room cap", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockPaidEntitlement();
		mockExistingRooms(
			Array.from({ length: 25 }, (_, index) => ({
				name: String(index + 1),
				property_id: PROPERTY_ID,
			})),
		);

		const res = await createRooms(createRequest(validBody));

		expect(res.status).toBe(201);
		expect(mockInsert).toHaveBeenCalled();
	});

	it("should return 401 when user is not authenticated", async () => {
		mockUnauthenticated();

		const res = await createRooms(createRequest(validBody));
		const data = await res.json();

		expect(res.status).toBe(401);
		expect(data.error).toBe("Unauthorized");
	});

	it("should return 404 when property does not exist", async () => {
		mockAuthenticatedUser();
		mockPropertyMissing();

		const res = await createRooms(createRequest(validBody));
		const data = await res.json();

		expect(res.status).toBe(404);
		expect(data.error).toBe("Property not found");
		expect(mockInsert).not.toHaveBeenCalled();
	});

	it.each<[string, Record<string, unknown>]>([
		["a count below 1", { ...validBody, count: 0 }],
		["a count above 10", { ...validBody, count: 11 }],
		["a non-integer count", { ...validBody, count: 2.5 }],
		["a missing propertyId", { count: 2 }],
		["an invalid propertyId", { ...validBody, propertyId: "not-a-uuid" }],
		["a negative monthlyRent", { ...validBody, monthlyRent: -1 }],
	])("should return 400 for %s", async (_label, body) => {
		mockAuthenticatedUser();

		const res = await createRooms(createRequest(body));
		const data = await res.json();

		expect(res.status).toBe(400);
		expect(data.error).toBeDefined();
	});

	it("should return 500 when database error occurs while loading rooms", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockNoEntitlement();
		mockRoomsEq.mockResolvedValue({
			data: null,
			error: { code: "some-error", message: "DB failure" },
		});
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		const res = await createRooms(createRequest(validBody));
		const data = await res.json();

		expect(res.status).toBe(500);
		expect(data.error).toBe("Internal Server Error");
		expect(mockInsert).not.toHaveBeenCalled();

		consoleSpy.mockRestore();
	});

	it("should return 500 when database error occurs during insert", async () => {
		mockAuthenticatedUser();
		mockPropertyExists();
		mockNoEntitlement();
		mockInsertSelect.mockResolvedValue({
			data: null,
			error: { code: "some-error", message: "DB failure" },
		});
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		const res = await createRooms(createRequest(validBody));
		const data = await res.json();

		expect(res.status).toBe(500);
		expect(data.error).toBe("Internal Server Error");

		consoleSpy.mockRestore();
	});
});
