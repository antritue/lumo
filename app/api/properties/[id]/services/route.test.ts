import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PropertyServiceInput } from "@/lib/validations/property-service";
import { createPropertyService, listPropertyServices } from "./route";

// Valid UUIDs required by z.uuid() in the validation schema.
const PROP_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER_ID = "bbbbbbbb-bbbb-4bbb-9bbb-bbbbbbbbbbbb";
const SVC_1_ID = "cccccccc-cccc-4ccc-accc-cccccccccccc";
const SVC_2_ID = "dddddddd-dddd-4ddd-bddd-dddddddddddd";

const mockGetClaims = vi.fn();
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockOrder = vi.fn();
const mockEq = vi.fn();
const mockEq2 = vi.fn();

vi.mock("@/lib/supabase-server", () => ({
	createSupabaseServerClient: vi.fn(() => ({
		auth: {
			getClaims: mockGetClaims,
		},
		from: vi.fn(() => ({
			select: mockSelect,
			insert: mockInsert,
		})),
	})),
}));

describe("GET /api/properties/[id]/services", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockSelect.mockReturnValue({ order: mockOrder });
		mockOrder.mockReturnValue({ eq: mockEq });
		mockEq.mockReturnValue({ eq: mockEq2 });
	});

	const createParams = (id: string) => ({
		params: Promise.resolve({ id }),
	});

	const mockAuthenticatedUser = () => {
		mockGetClaims.mockResolvedValue({
			data: { claims: { sub: USER_ID } },
		});
	};

	const mockUnauthenticated = () => {
		mockGetClaims.mockResolvedValue({
			data: null,
		});
	};

	it("should return 200 with list of property services for authenticated user", async () => {
		mockAuthenticatedUser();
		const mockRows = [
			{
				id: "ps-1",
				property_id: PROP_ID,
				service_id: SVC_1_ID,
				user_id: USER_ID,
				service_name: "WiFi",
				pricing_type: "flat",
				flat_amount: 50,
				unit_price: null,
				unit_label: null,
			},
			{
				id: "ps-2",
				property_id: PROP_ID,
				service_id: SVC_2_ID,
				user_id: USER_ID,
				service_name: "Electricity",
				pricing_type: "variable",
				flat_amount: null,
				unit_price: 0.15,
				unit_label: "kWh",
			},
		];
		mockEq2.mockResolvedValue({
			data: mockRows,
			error: null,
		});

		const req = new NextRequest(
			`http://localhost:3000/api/properties/${PROP_ID}/services`,
		);
		const res = await listPropertyServices(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data).toEqual([
			{
				id: "ps-1",
				propertyId: PROP_ID,
				serviceId: SVC_1_ID,
				userId: USER_ID,
				serviceName: "WiFi",
				pricingType: "flat",
				flatAmount: 50,
				unitPrice: null,
				unitLabel: null,
			},
			{
				id: "ps-2",
				propertyId: PROP_ID,
				serviceId: SVC_2_ID,
				userId: USER_ID,
				serviceName: "Electricity",
				pricingType: "variable",
				flatAmount: null,
				unitPrice: 0.15,
				unitLabel: "kWh",
			},
		]);
	});

	it("should return 401 when user is not authenticated", async () => {
		mockUnauthenticated();

		const req = new NextRequest(
			`http://localhost:3000/api/properties/${PROP_ID}/services`,
		);
		const res = await listPropertyServices(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(401);
		expect(data.error).toBe("Unauthorized");
	});

	it("should return 500 when database error occurs", async () => {
		mockAuthenticatedUser();
		mockEq2.mockResolvedValue({
			data: null,
			error: { code: "some-error", message: "DB failure" },
		});

		const req = new NextRequest(
			`http://localhost:3000/api/properties/${PROP_ID}/services`,
		);
		const res = await listPropertyServices(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(500);
		expect(data.error).toBe("Internal Server Error");
	});
});

describe("POST /api/properties/[id]/services", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockInsert.mockReturnValue({ select: mockSelect });
		mockSelect.mockReturnValue({ single: vi.fn() });
	});

	const createParams = (id: string) => ({
		params: Promise.resolve({ id }),
	});

	const createRequest = (
		body: Partial<PropertyServiceInput> | Record<string, unknown>,
	) => {
		return new NextRequest(
			`http://localhost:3000/api/properties/${PROP_ID}/services`,
			{
				method: "POST",
				body: JSON.stringify(body),
			},
		);
	};

	const mockAuthenticatedUser = () => {
		mockGetClaims.mockResolvedValue({
			data: { claims: { sub: USER_ID } },
		});
	};

	const mockUnauthenticated = () => {
		mockGetClaims.mockResolvedValue({
			data: null,
		});
	};

	it("should return 201 when creating a property service", async () => {
		mockAuthenticatedUser();
		const mockSingle = vi.fn();
		mockSelect.mockReturnValue({ single: mockSingle });
		mockSingle.mockResolvedValueOnce({
			data: {
				id: "ps-1",
				property_id: PROP_ID,
				user_id: USER_ID,
				service_name: "WiFi",
				pricing_type: "flat",
				flat_amount: 50,
				unit_price: null,
				unit_label: null,
			},
			error: null,
		});

		const req = createRequest({
			serviceName: "WiFi",
			pricingType: "flat",
			flatAmount: 50,
		});
		const res = await createPropertyService(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(201);
		expect(data).toEqual({
			id: "ps-1",
			propertyId: PROP_ID,
			userId: USER_ID,
			serviceName: "WiFi",
			pricingType: "flat",
			flatAmount: 50,
			unitPrice: null,
			unitLabel: null,
		});
	});

	it("persists is_metered when creating a metered service", async () => {
		mockAuthenticatedUser();
		mockInsert.mockReturnValue({
			select: () => ({
				single: vi.fn().mockResolvedValue({
					data: {
						id: "ps-3",
						property_id: PROP_ID,
						user_id: USER_ID,
						service_name: "Electricity",
						pricing_type: "variable",
						unit_price: 3500,
						unit_label: "kWh",
						flat_amount: null,
						is_metered: true,
					},
					error: null,
				}),
			}),
		});

		const req = createRequest({
			serviceName: "Electricity",
			pricingType: "variable",
			unitPrice: 3500,
			unitLabel: "kWh",
			isMetered: true,
		});
		const res = await createPropertyService(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(201);
		expect(data.isMetered).toBe(true);
		expect(mockInsert).toHaveBeenCalledWith(
			expect.objectContaining({ is_metered: true }),
		);
	});

	it("should return 401 when user is not authenticated", async () => {
		mockUnauthenticated();

		const req = createRequest({
			serviceName: "WiFi",
			pricingType: "flat",
		});
		const res = await createPropertyService(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(401);
		expect(data.error).toBe("Unauthorized");
	});

	it("should return 400 when required field is missing", async () => {
		mockAuthenticatedUser();

		const req = createRequest({ pricingType: "flat" } as Record<
			string,
			unknown
		>);
		const res = await createPropertyService(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(400);
		expect(data.error).toBeDefined();
	});

	it("should return 409 when a service with the same name already exists", async () => {
		mockAuthenticatedUser();
		const mockSingle = vi.fn();
		mockSelect.mockReturnValue({ single: mockSingle });
		mockSingle.mockResolvedValueOnce({
			data: null,
			error: { code: "23505", message: "duplicate key value" },
		});

		const req = createRequest({
			serviceName: "WiFi",
			pricingType: "flat",
		});
		const res = await createPropertyService(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(409);
		expect(data.error).toBe("A service with this name already exists");
	});

	it("should return 500 when database error occurs", async () => {
		mockAuthenticatedUser();
		const mockSingle = vi.fn();
		mockSelect.mockReturnValue({ single: mockSingle });
		mockSingle.mockResolvedValueOnce({
			data: null,
			error: { code: "some-error", message: "DB failure" },
		});

		const req = createRequest({
			serviceName: "WiFi",
			pricingType: "flat",
		});
		const res = await createPropertyService(req, createParams(PROP_ID));
		const data = await res.json();

		expect(res.status).toBe(500);
		expect(data.error).toBe("Internal Server Error");
	});
});
