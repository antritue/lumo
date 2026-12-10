import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteRentPayment, updateRentPayment } from "./route";

const mockGetUser = vi.fn();
const mockDelete = vi.fn();
const mockUpdate = vi.fn();
const mockSelect = vi.fn();
const mockSingle = vi.fn();
const mockEq = vi.fn();
const mockEq2 = vi.fn();
const mockExistingSelect = vi.fn();
const mockExistingEq = vi.fn();
const mockExistingEq2 = vi.fn();
const mockExistingSingle = vi.fn();
const mockIsRoomPaymentLocked = vi.fn();
const mockGetUserEntitlement = vi.fn();

vi.mock("@/lib/entitlement", () => ({
	isRoomPaymentLocked: (...args: unknown[]) => mockIsRoomPaymentLocked(...args),
	getUserEntitlement: (...args: unknown[]) => mockGetUserEntitlement(...args),
}));

vi.mock("@/lib/supabase-server", () => ({
	createSupabaseServerClient: vi.fn(() => ({
		auth: {
			getUser: mockGetUser,
		},
		from: vi.fn(() => ({
			delete: mockDelete,
			update: mockUpdate,
			select: mockExistingSelect,
		})),
	})),
}));

describe("PATCH /api/rent-payments/:id", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockUpdate.mockReturnValue({ eq: mockEq });
		mockEq.mockReturnValue({ eq: mockEq2 });
		mockEq2.mockReturnValue({ select: mockSelect });
		mockSelect.mockReturnValue({ single: mockSingle });
		mockExistingSelect.mockReturnValue({ eq: mockExistingEq });
		mockExistingEq.mockReturnValue({ eq: mockExistingEq2 });
		mockExistingEq2.mockReturnValue({ single: mockExistingSingle });
		mockExistingSingle.mockResolvedValue({
			data: { room_id: "room-1", period: "2026-03" },
			error: null,
		});
		mockIsRoomPaymentLocked.mockResolvedValue(false);
		mockGetUserEntitlement.mockResolvedValue(null);
	});

	const createRequest = (id: string, body: Record<string, unknown>) => {
		return new NextRequest(`http://localhost:3000/api/rent-payments/${id}`, {
			method: "PATCH",
			body: JSON.stringify(body),
		});
	};

	const createParams = (id: string) => ({
		params: Promise.resolve({ id }),
	});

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

	it("should return 200 when authenticated user updates payment period", async () => {
		mockAuthenticatedUser();
		const mockPayment = {
			id: "payment-1",
			room_id: "room-1",
			user_id: "test-user-id",
			period: "2026-04",
			rent_amount: 500,
			status: "pending",
		};
		mockSingle.mockResolvedValue({
			data: mockPayment,
			error: null,
		});

		const req = createRequest("payment-1", { period: "2026-04" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data).toEqual({
			id: "payment-1",
			roomId: "room-1",
			userId: "test-user-id",
			period: "2026-04",
			rentAmount: 500,
			status: "pending",
		});
		expect(mockUpdate).toHaveBeenCalledWith({ period: "2026-04" });
		expect(mockEq).toHaveBeenCalledWith("id", "payment-1");
		expect(mockEq2).toHaveBeenCalledWith("user_id", "test-user-id");
	});

	it("should return 200 when authenticated user updates payment rentAmount", async () => {
		mockAuthenticatedUser();
		const mockPayment = {
			id: "payment-1",
			room_id: "room-1",
			user_id: "test-user-id",
			period: "2026-03",
			rent_amount: 750,
			status: "pending",
		};
		mockSingle.mockResolvedValue({
			data: mockPayment,
			error: null,
		});

		const req = createRequest("payment-1", { rentAmount: 750 });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data.rentAmount).toBe(750);
		expect(mockUpdate).toHaveBeenCalledWith({ rent_amount: 750 });
	});

	it("should return 200 when authenticated user updates payment status", async () => {
		mockAuthenticatedUser();
		const mockPayment = {
			id: "payment-1",
			room_id: "room-1",
			user_id: "test-user-id",
			period: "2026-03",
			rent_amount: 500,
			status: "paid",
		};
		mockSingle.mockResolvedValue({
			data: mockPayment,
			error: null,
		});

		const req = createRequest("payment-1", { status: "paid" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data.status).toBe("paid");
		expect(mockUpdate).toHaveBeenCalledWith({ status: "paid" });
	});

	it("should return 200 when updating multiple fields", async () => {
		mockAuthenticatedUser();
		const mockPayment = {
			id: "payment-1",
			room_id: "room-1",
			user_id: "test-user-id",
			period: "2026-05",
			rent_amount: 800,
			status: "paid",
		};
		mockSingle.mockResolvedValue({
			data: mockPayment,
			error: null,
		});

		const req = createRequest("payment-1", {
			period: "2026-05",
			rentAmount: 800,
			status: "paid",
		});
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data.period).toBe("2026-05");
		expect(data.rentAmount).toBe(800);
		expect(data.status).toBe("paid");
		expect(mockUpdate).toHaveBeenCalledWith({
			period: "2026-05",
			rent_amount: 800,
			status: "paid",
		});
	});

	it("should not update payer snapshot fields", async () => {
		mockAuthenticatedUser();
		mockSingle.mockResolvedValue({
			data: {
				id: "payment-1",
				room_id: "room-1",
				user_id: "test-user-id",
				period: "2026-04",
				rent_amount: 500,
				status: "pending",
				payer_tenant_id: "tenant-1",
				payer_name: "Anh Nguyen",
			},
			error: null,
		});

		const req = createRequest("payment-1", {
			period: "2026-04",
			payerTenantId: "tenant-2",
			payerName: "Binh Le",
		});
		const res = await updateRentPayment(req, createParams("payment-1"));

		expect(res.status).toBe(200);
		expect(mockUpdate).toHaveBeenCalledWith({ period: "2026-04" });
	});

	it("should return 403 when changing the period on a locked room", async () => {
		mockAuthenticatedUser();
		mockExistingSingle.mockResolvedValue({
			data: { room_id: "room-11", period: "2026-03" },
			error: null,
		});
		mockIsRoomPaymentLocked.mockResolvedValue(true);

		const req = createRequest("payment-1", { period: "2026-04" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(403);
		expect(data.error).toBe("PAYMENT_RECORD_LOCKED");
		expect(mockUpdate).not.toHaveBeenCalled();
	});

	it("should still allow same-period edits on a locked room", async () => {
		mockAuthenticatedUser();
		mockExistingSingle.mockResolvedValue({
			data: { room_id: "room-11", period: "2026-03" },
			error: null,
		});
		mockIsRoomPaymentLocked.mockResolvedValue(true);
		mockSingle.mockResolvedValue({
			data: {
				id: "payment-1",
				room_id: "room-11",
				user_id: "test-user-id",
				period: "2026-03",
				rent_amount: 900,
				status: "paid",
			},
			error: null,
		});

		const req = createRequest("payment-1", {
			period: "2026-03",
			rentAmount: 900,
			status: "paid",
		});
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(200);
		expect(data.rentAmount).toBe(900);
		expect(mockIsRoomPaymentLocked).not.toHaveBeenCalled();
	});

	it("should return 404 when the record does not exist and the period changes", async () => {
		mockAuthenticatedUser();
		mockExistingSingle.mockResolvedValue({
			data: null,
			error: { code: "PGRST116", message: "No rows found" },
		});

		const req = createRequest("non-existent-id", { period: "2026-04" });
		const res = await updateRentPayment(req, createParams("non-existent-id"));
		const data = await res.json();

		expect(res.status).toBe(404);
		expect(data.error).toBe("Payment record not found");
	});

	it("should return 401 when user is not authenticated", async () => {
		mockUnauthenticated();

		const req = createRequest("payment-1", { period: "2026-04" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(401);
		expect(data.error).toBe("Unauthorized");
	});

	it("should return 400 when period is invalid format", async () => {
		mockAuthenticatedUser();

		const req = createRequest("payment-1", { period: "invalid" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(400);
		expect(data.error).toBeDefined();
	});

	it("should return 400 when rentAmount is not positive", async () => {
		mockAuthenticatedUser();

		const req = createRequest("payment-1", { rentAmount: -100 });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(400);
		expect(data.error).toBeDefined();
	});

	it("should return 400 when status is invalid", async () => {
		mockAuthenticatedUser();

		const req = createRequest("payment-1", { status: "invalid" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(400);
		expect(data.error).toBeDefined();
	});

	it("should return 404 when payment record is not found", async () => {
		mockAuthenticatedUser();
		mockSingle.mockResolvedValue({
			data: null,
			error: { code: "PGRST116", message: "No rows found" },
		});

		const req = createRequest("non-existent-id", { period: "2026-04" });
		const res = await updateRentPayment(req, createParams("non-existent-id"));
		const data = await res.json();

		expect(res.status).toBe(404);
		expect(data.error).toBe("Payment record not found");
	});

	it("should return 500 when database error occurs", async () => {
		mockAuthenticatedUser();
		mockSingle.mockResolvedValue({
			data: null,
			error: { code: "some-error", message: "DB failure" },
		});

		const req = createRequest("payment-1", { period: "2026-04" });
		const res = await updateRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(500);
		expect(data.error).toBe("Internal Server Error");
	});
});

describe("DELETE /api/rent-payments/:id", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockDelete.mockReturnValue({ eq: mockEq });
		mockEq.mockReturnValue({ eq: mockEq2 });
	});

	const createRequest = (id: string) => {
		return new NextRequest(`http://localhost:3000/api/rent-payments/${id}`, {
			method: "DELETE",
		});
	};

	const createParams = (id: string) => ({
		params: Promise.resolve({ id }),
	});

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

	it("should return 204 when authenticated user deletes their payment record", async () => {
		mockAuthenticatedUser();
		mockEq2.mockResolvedValue({
			error: null,
			count: 1,
		});

		const req = createRequest("payment-1");
		const res = await deleteRentPayment(req, createParams("payment-1"));

		expect(res.status).toBe(204);
		expect(mockDelete).toHaveBeenCalledWith({ count: "exact" });
		expect(mockEq).toHaveBeenCalledWith("id", "payment-1");
		expect(mockEq2).toHaveBeenCalledWith("user_id", "test-user-id");
	});

	it("should return 401 when user is not authenticated", async () => {
		mockUnauthenticated();

		const req = createRequest("payment-1");
		const res = await deleteRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(401);
		expect(data.error).toBe("Unauthorized");
	});

	it("should return 404 when payment record is not found", async () => {
		mockAuthenticatedUser();
		mockEq2.mockResolvedValue({
			error: null,
			count: 0,
		});

		const req = createRequest("non-existent-id");
		const res = await deleteRentPayment(req, createParams("non-existent-id"));
		const data = await res.json();

		expect(res.status).toBe(404);
		expect(data.error).toBe("Payment record not found");
	});

	it("should return 500 when database error occurs", async () => {
		mockAuthenticatedUser();
		mockEq2.mockResolvedValue({
			data: null,
			error: { code: "some-error", message: "DB failure" },
		});

		const req = createRequest("payment-1");
		const res = await deleteRentPayment(req, createParams("payment-1"));
		const data = await res.json();

		expect(res.status).toBe(500);
		expect(data.error).toBe("Internal Server Error");
	});
});
