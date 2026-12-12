import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { RoomLimitReachedError, useRoomsStore } from "./store";
import type { Room } from "./types";

Object.defineProperty(global, "crypto", {
	value: {
		randomUUID: () => "test-uuid",
	},
});

const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockRoom = (overrides: Partial<Room> = {}): Room => ({
	id: "test-uuid",
	propertyId: "prop-1",
	name: "Room",
	monthlyRent: null,
	notes: null,
	...overrides,
});

const authenticate = () => {
	useAuthStore.setState({ user: { id: "user-123" } as User });
};

const mockErrorConsole = () =>
	vi.spyOn(console, "error").mockImplementation(() => {});

describe("RoomsStore", () => {
	beforeEach(() => {
		useRoomsStore.setState({
			rooms: [],
			allRoomsStatus: "idle",
			propertyRoomsRequest: null,
			roomRequest: null,
		});
		useTenantsStore.setState({ tenants: [] });
		useAuthStore.setState({ user: null });
		mockFetch.mockReset();
	});

	describe("fetchAllRooms", () => {
		it("does not fetch when unauthenticated", async () => {
			await useRoomsStore.getState().fetchAllRooms();

			expect(mockFetch).not.toHaveBeenCalled();
			expect(useRoomsStore.getState().allRoomsStatus).toBe("idle");
		});

		it("fetches and replaces rooms when authenticated", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [mockRoom({ id: "stale", name: "Stale Room" })],
			});

			const mockResponse = [
				mockRoom({ id: "r1", propertyId: "prop-1", name: "Room 1" }),
				mockRoom({ id: "r2", propertyId: "prop-2", name: "Room 2" }),
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse,
			});

			await useRoomsStore.getState().fetchAllRooms();

			const { rooms, allRoomsStatus } = useRoomsStore.getState();
			expect(rooms).toEqual(mockResponse);
			expect(allRoomsStatus).toBe("loaded");
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms",
				expect.objectContaining({
					method: "GET",
					credentials: "include",
				}),
			);
		});

		it("deduplicates concurrent fetches", async () => {
			authenticate();

			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => [mockRoom({ id: "r1", name: "Room 1" })],
			});

			await Promise.all([
				useRoomsStore.getState().fetchAllRooms(),
				useRoomsStore.getState().fetchAllRooms(),
			]);

			expect(mockFetch).toHaveBeenCalledTimes(1);
		});

		it("handles fetch error gracefully", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(useRoomsStore.getState().fetchAllRooms()).rejects.toThrow(
				"Failed to fetch rooms",
			);

			const { rooms, allRoomsStatus } = useRoomsStore.getState();
			expect(rooms).toEqual([]);
			expect(allRoomsStatus).toBe("idle");
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("fetchRoomsByPropertyId", () => {
		it("does not fetch when unauthenticated", async () => {
			await useRoomsStore.getState().fetchRoomsByPropertyId("prop-1");

			expect(mockFetch).not.toHaveBeenCalled();
			expect(useRoomsStore.getState().propertyRoomsRequest).toBeNull();
		});

		it("fetches and sets rooms when authenticated", async () => {
			authenticate();

			const mockResponse = [
				mockRoom({ id: "r1", name: "Room 1", monthlyRent: 1000 }),
				mockRoom({ id: "r2", name: "Room 2", notes: "Corner unit" }),
			];

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse,
			});

			await useRoomsStore.getState().fetchRoomsByPropertyId("prop-1");

			const { rooms, propertyRoomsRequest } = useRoomsStore.getState();
			expect(rooms).toEqual(mockResponse);
			expect(propertyRoomsRequest).toBeNull();
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms?propertyId=prop-1",
				expect.objectContaining({
					method: "GET",
					credentials: "include",
				}),
			);
		});

		it("replaces existing rooms for the same property", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [
					mockRoom({ id: "old-1", name: "Old Room" }),
					mockRoom({ id: "other-1", propertyId: "prop-2", name: "Other Room" }),
				],
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => [
					mockRoom({ id: "new-1", name: "New Room", monthlyRent: 500 }),
				],
			});

			await useRoomsStore.getState().fetchRoomsByPropertyId("prop-1");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(2);
			expect(rooms.find((r) => r.propertyId === "prop-1")?.name).toBe(
				"New Room",
			);
			expect(rooms.find((r) => r.propertyId === "prop-2")?.name).toBe(
				"Other Room",
			);
		});

		it("handles fetch error gracefully", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				useRoomsStore.getState().fetchRoomsByPropertyId("prop-1"),
			).rejects.toThrow("Failed to fetch rooms");

			const { rooms, propertyRoomsRequest } = useRoomsStore.getState();
			expect(rooms).toEqual([]);
			expect(propertyRoomsRequest).toEqual({
				id: "prop-1",
				status: "failed",
			});
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});

		it("deduplicates concurrent fetches for the same property", async () => {
			authenticate();

			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => [
					mockRoom({ id: "r1", name: "Room 1", monthlyRent: 1000 }),
				],
			});

			await Promise.all([
				useRoomsStore.getState().fetchRoomsByPropertyId("prop-1"),
				useRoomsStore.getState().fetchRoomsByPropertyId("prop-1"),
			]);

			expect(mockFetch).toHaveBeenCalledTimes(1);
		});

		it("fetches rooms for different properties sequentially", async () => {
			authenticate();

			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: async () => [
						mockRoom({ id: "r1", name: "Room 1", monthlyRent: 1000 }),
					],
				})
				.mockResolvedValueOnce({
					ok: true,
					json: async () => [
						mockRoom({
							id: "r2",
							propertyId: "prop-2",
							name: "Room A",
							monthlyRent: 500,
						}),
					],
				});

			await useRoomsStore.getState().fetchRoomsByPropertyId("prop-1");
			await useRoomsStore.getState().fetchRoomsByPropertyId("prop-2");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(2);
			expect(rooms.find((r) => r.propertyId === "prop-1")?.name).toBe("Room 1");
			expect(rooms.find((r) => r.propertyId === "prop-2")?.name).toBe("Room A");
			expect(mockFetch).toHaveBeenCalledTimes(2);
		});
	});

	describe("createRoom", () => {
		it("creates room locally when unauthenticated", async () => {
			await useRoomsStore.getState().createRoom("prop-1", "Master Bedroom");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(1);
			expect(rooms[0]).toEqual(mockRoom({ name: "Master Bedroom" }));
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("creates room locally with optional fields when unauthenticated", async () => {
			await useRoomsStore
				.getState()
				.createRoom("prop-1", "Suite", 1500, "Corner unit");

			const { rooms } = useRoomsStore.getState();
			expect(rooms[0]).toMatchObject({
				name: "Suite",
				monthlyRent: 1500,
				notes: "Corner unit",
			});
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("calls API and updates state when authenticated", async () => {
			authenticate();

			const serverRoom = mockRoom({
				id: "server-id",
				name: "Server Room",
				monthlyRent: 2000,
				notes: "Server notes",
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => serverRoom,
			});

			await useRoomsStore
				.getState()
				.createRoom("prop-1", "Server Room", 2000, "Server notes");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(1);
			expect(rooms[0]).toEqual(serverRoom);

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms",
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify({
						name: "Server Room",
						propertyId: "prop-1",
						monthlyRent: 2000,
						notes: "Server notes",
					}),
				}),
			);
		});

		it("handles API error gracefully", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				useRoomsStore.getState().createRoom("prop-1", "Error Room"),
			).rejects.toThrow("Failed to create room");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(0);
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});

		it("throws RoomLimitReachedError on a 403 response", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false, status: 403 });

			await expect(
				useRoomsStore.getState().createRoom("prop-1", "Limit Room"),
			).rejects.toThrow(RoomLimitReachedError);

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(0);
		});
	});

	describe("createRooms", () => {
		it("creates numbered rooms locally when unauthenticated", async () => {
			useRoomsStore.setState({
				rooms: [
					mockRoom({ id: "1", propertyId: "prop-1", name: "1" }),
					mockRoom({ id: "2", propertyId: "prop-1", name: "2" }),
					mockRoom({ id: "3", propertyId: "prop-2", name: "9" }),
				],
			});

			await useRoomsStore.getState().createRooms("prop-1", 3, 1500);

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(6);
			expect(rooms.slice(3)).toEqual([
				mockRoom({ id: "test-uuid", name: "3", monthlyRent: 1500 }),
				mockRoom({ id: "test-uuid", name: "4", monthlyRent: 1500 }),
				mockRoom({ id: "test-uuid", name: "5", monthlyRent: 1500 }),
			]);
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("ignores prefixed names when numbering locally", async () => {
			useRoomsStore.setState({
				rooms: [mockRoom({ id: "1", propertyId: "prop-1", name: "Room 101" })],
			});

			await useRoomsStore.getState().createRooms("prop-1", 2);

			const created = useRoomsStore.getState().rooms.slice(1);
			expect(created.map((room) => room.name)).toEqual(["1", "2"]);
			expect(created.every((room) => room.monthlyRent === null)).toBe(true);
		});

		it("calls the bulk API and appends created rooms when authenticated", async () => {
			authenticate();

			const serverRooms = [
				mockRoom({ id: "server-1", name: "8", monthlyRent: 1500 }),
				mockRoom({ id: "server-2", name: "9", monthlyRent: 1500 }),
			];
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => serverRooms,
			});

			useRoomsStore.setState({
				rooms: [mockRoom({ id: "1", propertyId: "prop-1", name: "7" })],
			});

			await useRoomsStore.getState().createRooms("prop-1", 2, 1500);

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(3);
			expect(rooms.slice(1)).toEqual(serverRooms);

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms/bulk",
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify({
						propertyId: "prop-1",
						count: 2,
						monthlyRent: 1500,
					}),
				}),
			);
		});

		it("throws RoomLimitReachedError on a 403 response", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false, status: 403 });

			await expect(
				useRoomsStore.getState().createRooms("prop-1", 6),
			).rejects.toThrow(RoomLimitReachedError);

			expect(useRoomsStore.getState().rooms).toHaveLength(0);
		});

		it("handles bulk API errors without adding rooms", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
			const consoleSpy = mockErrorConsole();

			await expect(
				useRoomsStore.getState().createRooms("prop-1", 2),
			).rejects.toThrow("Failed to create rooms");

			expect(useRoomsStore.getState().rooms).toHaveLength(0);
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("updateRoom", () => {
		it("updates room locally when unauthenticated", async () => {
			useRoomsStore.setState({
				rooms: [
					mockRoom({ id: "1", name: "Room 1" }),
					mockRoom({ id: "2", name: "Room 2" }),
				],
			});

			await useRoomsStore.getState().updateRoom("2", "Updated");

			const { rooms } = useRoomsStore.getState();
			expect(rooms[0].name).toBe("Room 1");
			expect(rooms[1].name).toBe("Updated");
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("calls API and updates state when authenticated", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [
					mockRoom({
						id: "1",
						name: "Original",
						monthlyRent: 1000,
						notes: "Old notes",
					}),
					mockRoom({ id: "2", name: "Room 2" }),
				],
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () =>
					mockRoom({
						id: "1",
						name: "Updated",
						monthlyRent: 2000,
						notes: "New notes",
					}),
			});

			await useRoomsStore
				.getState()
				.updateRoom("1", "Updated", 2000, "New notes");

			const { rooms } = useRoomsStore.getState();
			expect(rooms[0].name).toBe("Updated");
			expect(rooms[0].monthlyRent).toBe(2000);
			expect(rooms[0].notes).toBe("New notes");
			expect(rooms[1].name).toBe("Room 2");

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms/1",
				expect.objectContaining({
					method: "PATCH",
					body: JSON.stringify({
						name: "Updated",
						monthlyRent: 2000,
						notes: "New notes",
					}),
				}),
			);
		});

		it("handles API error gracefully", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [
					mockRoom({
						id: "1",
						name: "Original",
						monthlyRent: 1000,
						notes: "Old",
					}),
				],
			});

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(
				useRoomsStore.getState().updateRoom("1", "Updated", 2000, "New"),
			).rejects.toThrow("Failed to update room");

			const { rooms } = useRoomsStore.getState();
			expect(rooms[0].name).toBe("Original");
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("deleteRoom", () => {
		it("deletes room locally when unauthenticated", async () => {
			useRoomsStore.setState({
				rooms: [
					mockRoom({ id: "1", name: "Keep" }),
					mockRoom({ id: "2", name: "Delete" }),
				],
			});

			await useRoomsStore.getState().deleteRoom("2");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(1);
			expect(rooms[0].name).toBe("Keep");
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it("unassigns the room's tenant when the room is deleted locally", async () => {
			useRoomsStore.setState({
				rooms: [mockRoom({ id: "1", name: "Room 1" })],
			});
			useTenantsStore.setState({
				tenants: [
					{
						id: "t1",
						userId: "u1",
						roomId: "1",
						fullName: "Anh Nguyen",
						phone: null,
						email: null,
						notes: null,
					},
				],
			});

			await useRoomsStore.getState().deleteRoom("1");

			expect(useTenantsStore.getState().tenants[0].roomId).toBeNull();
		});

		it("calls API and removes room when authenticated", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [
					mockRoom({ id: "1", name: "Keep" }),
					mockRoom({ id: "2", name: "Delete" }),
				],
			});

			mockFetch.mockResolvedValueOnce({ ok: true, status: 204 });

			await useRoomsStore.getState().deleteRoom("2");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(1);
			expect(rooms[0].name).toBe("Keep");

			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms/2",
				expect.objectContaining({
					method: "DELETE",
					credentials: "include",
				}),
			);
		});

		it("handles API error gracefully", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [mockRoom({ id: "1", name: "Room 1" })],
			});

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await expect(useRoomsStore.getState().deleteRoom("1")).rejects.toThrow(
				"Failed to delete room",
			);

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(1);
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});
	});

	describe("fetchRoomById", () => {
		it("does not fetch when unauthenticated", async () => {
			await useRoomsStore.getState().fetchRoomById("room-1");

			expect(mockFetch).not.toHaveBeenCalled();
			expect(useRoomsStore.getState().rooms).toEqual([]);
		});

		it("fetches and sets room when authenticated", async () => {
			authenticate();

			const mockResponse = mockRoom({
				id: "room-1",
				name: "Master Bedroom",
				monthlyRent: 1200,
				notes: "Large room with balcony",
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockResponse,
			});

			await useRoomsStore.getState().fetchRoomById("room-1");

			const { rooms, roomRequest } = useRoomsStore.getState();
			expect(rooms).toEqual([mockResponse]);
			expect(roomRequest).toBeNull();
			expect(mockFetch).toHaveBeenCalledWith(
				"/api/rooms/room-1",
				expect.objectContaining({
					method: "GET",
					credentials: "include",
				}),
			);
		});

		it("handles 404 response without adding to store", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });

			await useRoomsStore.getState().fetchRoomById("room-1");

			const { rooms, roomRequest } = useRoomsStore.getState();
			expect(rooms).toEqual([]);
			expect(roomRequest).toBeNull();
		});

		it("removes a stale room when the room is no longer found", async () => {
			authenticate();

			useRoomsStore.setState({
				rooms: [mockRoom({ id: "room-1", name: "Deleted Room" })],
			});

			mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });

			await useRoomsStore.getState().fetchRoomById("room-1");

			expect(useRoomsStore.getState().rooms).toEqual([]);
		});

		it("clears a previous failure after a successful retry", async () => {
			authenticate();

			useRoomsStore.setState({
				roomRequest: { id: "room-1", status: "failed" },
			});

			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockRoom({ id: "room-1", name: "Recovered Room" }),
			});

			await useRoomsStore.getState().fetchRoomById("room-1");

			const { roomRequest, rooms } = useRoomsStore.getState();
			expect(roomRequest).toBeNull();
			expect(rooms).toEqual([
				mockRoom({ id: "room-1", name: "Recovered Room" }),
			]);
		});

		it("handles fetch error gracefully", async () => {
			authenticate();

			mockFetch.mockResolvedValueOnce({ ok: false });

			const consoleSpy = mockErrorConsole();

			await useRoomsStore.getState().fetchRoomById("room-1");

			const { rooms, roomRequest } = useRoomsStore.getState();
			expect(rooms).toEqual([]);
			expect(roomRequest).toEqual({ id: "room-1", status: "failed" });
			expect(consoleSpy).toHaveBeenCalled();

			consoleSpy.mockRestore();
		});

		it("deduplicates concurrent fetches for the same room", async () => {
			authenticate();

			mockFetch.mockResolvedValue({
				ok: true,
				json: async () =>
					mockRoom({ id: "room-1", name: "Room 1", monthlyRent: 1000 }),
			});

			await Promise.all([
				useRoomsStore.getState().fetchRoomById("room-1"),
				useRoomsStore.getState().fetchRoomById("room-1"),
			]);

			expect(mockFetch).toHaveBeenCalledTimes(1);
		});

		it("fetches different rooms sequentially", async () => {
			authenticate();

			mockFetch
				.mockResolvedValueOnce({
					ok: true,
					json: async () =>
						mockRoom({ id: "room-1", name: "Room 1", monthlyRent: 1000 }),
				})
				.mockResolvedValueOnce({
					ok: true,
					json: async () =>
						mockRoom({ id: "room-2", name: "Room 2", monthlyRent: 500 }),
				});

			await useRoomsStore.getState().fetchRoomById("room-1");
			await useRoomsStore.getState().fetchRoomById("room-2");

			const { rooms } = useRoomsStore.getState();
			expect(rooms).toHaveLength(2);
			expect(rooms.find((r) => r.id === "room-1")?.name).toBe("Room 1");
			expect(rooms.find((r) => r.id === "room-2")?.name).toBe("Room 2");
			expect(mockFetch).toHaveBeenCalledTimes(2);
		});
	});

	describe("getRoomById", () => {
		it("returns room when found", () => {
			useRoomsStore.setState({
				rooms: [mockRoom({ id: "1", name: "Target Room", monthlyRent: 1500 })],
			});

			const result = useRoomsStore.getState().getRoomById("1");

			expect(result?.name).toBe("Target Room");
			expect(result?.monthlyRent).toBe(1500);
		});

		it("returns undefined when not found", () => {
			const result = useRoomsStore.getState().getRoomById("fake-id");

			expect(result).toBeUndefined();
		});
	});

	describe("clearStore", () => {
		it("resets all store data to initial state", () => {
			useRoomsStore.setState({
				rooms: [mockRoom({ id: "1", name: "Room 1", monthlyRent: 1500 })],
				allRoomsStatus: "loaded",
				propertyRoomsRequest: { id: "prop-1", status: "loading" },
				roomRequest: { id: "room-1", status: "failed" },
			});

			useRoomsStore.getState().clearStore();

			const state = useRoomsStore.getState();
			expect(state.rooms).toEqual([]);
			expect(state.allRoomsStatus).toBe("idle");
			expect(state.propertyRoomsRequest).toBeNull();
			expect(state.roomRequest).toBeNull();
		});
	});
});
