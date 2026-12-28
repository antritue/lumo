import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAuthUserId } from "./auth";

const mockGetClaims = vi.fn();
const supabase = { auth: { getClaims: mockGetClaims } } as never;

beforeEach(() => {
	vi.clearAllMocks();
});

describe("getAuthUserId", () => {
	it("returns the user id from verified claims", async () => {
		mockGetClaims.mockResolvedValue({
			data: { claims: { sub: "test-user-id" } },
			error: null,
		});

		await expect(getAuthUserId(supabase)).resolves.toBe("test-user-id");
	});

	it("returns null when token verification fails", async () => {
		mockGetClaims.mockResolvedValue({
			data: null,
			error: { message: "Invalid JWT signature" },
		});

		await expect(getAuthUserId(supabase)).resolves.toBeNull();
	});

	it("returns null when there is no session", async () => {
		mockGetClaims.mockResolvedValue({ data: null, error: null });

		await expect(getAuthUserId(supabase)).resolves.toBeNull();
	});

	it("returns null when verified claims have no user id", async () => {
		mockGetClaims.mockResolvedValue({
			data: { claims: {} },
			error: null,
		});

		await expect(getAuthUserId(supabase)).resolves.toBeNull();
	});
});
