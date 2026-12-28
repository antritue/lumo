import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "./route";

const mockGetClaims = vi.fn();
const mockEq = vi.fn();
const mockFrom = vi.fn();
const mockAdminDeleteUser = vi.fn();

vi.mock("@/lib/supabase-server", () => ({
	createSupabaseServerClient: vi.fn(() => ({
		auth: { getClaims: mockGetClaims },
		from: mockFrom,
	})),
}));

vi.mock("@/lib/supabase-admin", () => ({
	createSupabaseAdminClient: vi.fn(() => ({
		auth: { admin: { deleteUser: mockAdminDeleteUser } },
	})),
}));

describe("DELETE /api/settings/delete-account", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockFrom.mockReturnValue({ delete: () => ({ eq: mockEq }) });
		mockEq.mockResolvedValue({ error: null });
	});

	it("returns 401 when user is not authenticated", async () => {
		mockGetClaims.mockResolvedValue({ data: null, error: null });

		const res = await DELETE();

		expect(res.status).toBe(401);
	});

	it("returns 500 when data deletion fails", async () => {
		mockGetClaims.mockResolvedValue({
			data: { claims: { sub: "test-user-id" } },
			error: null,
		});
		mockEq.mockResolvedValue({ error: new Error("DB error") });

		const res = await DELETE();

		expect(res.status).toBe(500);
	});

	it("returns 204 and deletes auth user on success", async () => {
		mockGetClaims.mockResolvedValue({
			data: { claims: { sub: "test-user-id" } },
			error: null,
		});
		mockAdminDeleteUser.mockResolvedValue({ error: null });

		const res = await DELETE();

		expect(res.status).toBe(204);
		expect(mockFrom).toHaveBeenCalledTimes(8);
		for (const table of [
			"rent_payment_charges",
			"rent_payments",
			"room_service_overrides",
			"property_services",
			"tenants",
			"rooms",
			"properties",
			"user_entitlements",
		]) {
			expect(mockFrom).toHaveBeenCalledWith(table);
		}
		expect(mockAdminDeleteUser).toHaveBeenCalledWith("test-user-id");
	});
});
