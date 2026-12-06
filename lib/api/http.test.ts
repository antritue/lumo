import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest, HttpError } from "./http";

const mockFetch = vi.fn();
global.fetch = mockFetch;

const jsonResponse = (data: unknown, status = 200) => ({
	ok: true,
	status,
	json: async () => data,
});

describe("apiRequest", () => {
	beforeEach(() => {
		mockFetch.mockReset();
	});

	it("returns the parsed JSON body", async () => {
		mockFetch.mockResolvedValue(jsonResponse({ id: "room-1" }));

		const data = await apiRequest<{ id: string }>("/api/rooms/room-1", {
			method: "GET",
			credentials: "include",
			errorMessage: "Failed to fetch room",
		});

		expect(data).toEqual({ id: "room-1" });
	});

	it("passes the request init through to fetch", async () => {
		mockFetch.mockResolvedValue(jsonResponse({}));

		await apiRequest("/api/rooms", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ name: "Room 1" }),
			credentials: "include",
			errorMessage: "Failed to create room",
		});

		expect(mockFetch).toHaveBeenCalledWith("/api/rooms", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ name: "Room 1" }),
			credentials: "include",
		});
	});

	it("throws an HttpError carrying the message and status on non-2xx", async () => {
		mockFetch.mockResolvedValue({ ok: false, status: 500 });

		const error = await apiRequest("/api/rooms/room-1", {
			method: "PATCH",
			errorMessage: "Failed to update room",
		}).catch((err: unknown) => err);

		expect(error).toBeInstanceOf(HttpError);
		expect((error as HttpError).message).toBe("Failed to update room");
		expect((error as HttpError).status).toBe(500);
		expect((error as HttpError).name).toBe("HttpError");
	});

	it("returns undefined for a 204 without reading a body", async () => {
		const json = vi.fn();
		mockFetch.mockResolvedValue({ ok: true, status: 204, json });

		const data = await apiRequest("/api/rooms/room-1", {
			method: "DELETE",
			credentials: "include",
			errorMessage: "Failed to delete room",
		});

		expect(data).toBeUndefined();
		expect(json).not.toHaveBeenCalled();
	});

	it("propagates network failures unchanged", async () => {
		const networkError = new TypeError("Failed to fetch");
		mockFetch.mockRejectedValue(networkError);

		await expect(
			apiRequest("/api/rooms", {
				method: "GET",
				errorMessage: "Failed to fetch rooms",
			}),
		).rejects.toBe(networkError);
	});
});
