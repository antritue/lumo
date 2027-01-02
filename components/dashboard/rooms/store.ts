import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { useTenantsStore } from "@/components/dashboard/tenants/store";
import { track } from "@/lib/analytics";
import { apiRequest, HttpError } from "@/lib/api/http";
import { getNextRoomNumber } from "@/lib/rooms";
import {
	isScopedRequestLoading,
	type LoadStatus,
	type ScopedRequest,
} from "@/lib/store/request-state";
import type { Room } from "./types";

export class RoomLimitReachedError extends Error {
	constructor() {
		super("Room limit reached");
		this.name = "RoomLimitReachedError";
	}
}

interface RoomsState {
	rooms: Room[];
	allRoomsStatus: LoadStatus; // full-list request lifecycle
	propertyRoomsRequest: ScopedRequest | null; // current rooms-by-property request
	roomRequest: ScopedRequest | null; // current room-by-id request

	// Actions
	fetchAllRooms: () => Promise<void>;
	fetchRoomsByPropertyId: (propertyId: string) => Promise<void>;
	fetchRoomById: (roomId: string) => Promise<void>;
	createRoom: (
		propertyId: string,
		name: string,
		monthlyRent?: number | null,
		notes?: string | null,
	) => Promise<void>;
	createRooms: (
		propertyId: string,
		count: number,
		monthlyRent?: number | null,
	) => Promise<void>;
	updateRoom: (
		id: string,
		name: string,
		monthlyRent?: number | null,
		notes?: string | null,
	) => Promise<void>;
	deleteRoom: (id: string) => Promise<void>;
	clearStore: () => void;

	getRoomById: (id: string) => Room | undefined;
}

type RoomPatch = Partial<Pick<Room, "name" | "monthlyRent" | "notes">>;

function upsertRoom(rooms: Room[], room: Room): Room[] {
	return rooms.some((existing) => existing.id === room.id)
		? rooms.map((existing) => (existing.id === room.id ? room : existing))
		: [...rooms, room];
}

function removeRoom(rooms: Room[], id: string): Room[] {
	return rooms.filter((room) => room.id !== id);
}

export const useRoomsStore = create<RoomsState>()(
	devtools(
		(set, get) => ({
			rooms: [],
			allRoomsStatus: "idle",
			propertyRoomsRequest: null,
			roomRequest: null,

			fetchRoomById: async (roomId) => {
				if (!useAuthStore.getState().user) return;

				if (isScopedRequestLoading(get().roomRequest, roomId)) return;

				set({ roomRequest: { id: roomId, status: "loading" } });

				try {
					const room = await apiRequest<Room>(`/api/rooms/${roomId}`, {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch room",
					});

					set((state) => ({
						rooms: upsertRoom(state.rooms, room),
						roomRequest: null,
					}));
				} catch (error) {
					if (error instanceof HttpError && error.status === 404) {
						set((state) => ({
							rooms: removeRoom(state.rooms, roomId),
							roomRequest: null,
						}));
						return;
					}

					console.error("Failed to fetch room:", error);
					set({ roomRequest: { id: roomId, status: "failed" } });
				}
			},

			fetchAllRooms: async () => {
				if (!useAuthStore.getState().user) return;
				if (get().allRoomsStatus !== "idle") return;

				set({ allRoomsStatus: "loading" });

				try {
					const rooms = await apiRequest<Room[]>("/api/rooms", {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch rooms",
					});

					set({ rooms, allRoomsStatus: "loaded" });
				} catch (error) {
					console.error("Failed to fetch rooms:", error);
					// Stay retryable after a failure.
					set({ allRoomsStatus: "idle" });
					throw error;
				}
			},

			fetchRoomsByPropertyId: async (propertyId) => {
				if (!useAuthStore.getState().user) return;

				if (isScopedRequestLoading(get().propertyRoomsRequest, propertyId)) {
					return;
				}

				set({
					propertyRoomsRequest: { id: propertyId, status: "loading" },
				});

				try {
					const incoming = await apiRequest<Room[]>(
						`/api/rooms?propertyId=${propertyId}`,
						{
							method: "GET",
							credentials: "include",
							errorMessage: "Failed to fetch rooms",
						},
					);

					set((state) => ({
						rooms: [
							...state.rooms.filter((room) => room.propertyId !== propertyId),
							...incoming,
						],
						propertyRoomsRequest: null,
					}));
				} catch (error) {
					console.error("Failed to fetch rooms:", error);
					set({
						propertyRoomsRequest: { id: propertyId, status: "failed" },
					});
					throw error;
				}
			},

			createRoom: async (
				propertyId,
				name,
				monthlyRent = null,
				notes = null,
			) => {
				const input = { name, propertyId, monthlyRent, notes };
				const user = useAuthStore.getState().user;

				const created: Room = user
					? await apiRequest<Room>("/api/rooms", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify(input),
							credentials: "include",
							errorMessage: "Failed to create room",
						}).catch((error) => {
							if (error instanceof HttpError && error.status === 403) {
								throw new RoomLimitReachedError();
							}
							console.error("Failed to create room:", error);
							throw error;
						})
					: { id: crypto.randomUUID(), ...input };

				set((state) => ({ rooms: [...state.rooms, created] }));
				track("room_created", { mode: user ? "user" : "guest", count: 1 });
			},

			createRooms: async (propertyId, count, monthlyRent = null) => {
				const user = useAuthStore.getState().user;
				const mode = user ? "user" : "guest";

				if (user) {
					const created = await apiRequest<Room[]>("/api/rooms/bulk", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ propertyId, count, monthlyRent }),
						credentials: "include",
						errorMessage: "Failed to create rooms",
					}).catch((error) => {
						if (error instanceof HttpError && error.status === 403) {
							throw new RoomLimitReachedError();
						}
						console.error("Failed to create rooms:", error);
						throw error;
					});

					set((state) => ({ rooms: [...state.rooms, ...created] }));
					track("room_created", { mode, count });
					return;
				}

				const start = getNextRoomNumber(
					get()
						.rooms.filter((room) => room.propertyId === propertyId)
						.map((room) => room.name),
				);

				const created: Room[] = Array.from({ length: count }, (_, index) => ({
					id: crypto.randomUUID(),
					propertyId,
					name: String(start + index),
					monthlyRent,
					notes: null,
				}));

				set((state) => ({ rooms: [...state.rooms, ...created] }));
				track("room_created", { mode, count });
			},

			updateRoom: async (id, name, monthlyRent, notes) => {
				const patch: RoomPatch = { name };
				if (monthlyRent !== undefined) patch.monthlyRent = monthlyRent;
				if (notes !== undefined) patch.notes = notes;

				let updated: Room;
				if (useAuthStore.getState().user) {
					updated = await apiRequest<Room>(`/api/rooms/${id}`, {
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(patch),
						credentials: "include",
						errorMessage: "Failed to update room",
					}).catch((error) => {
						console.error("Failed to update room:", error);
						throw error;
					});
				} else {
					const existing = get().rooms.find((room) => room.id === id);
					if (!existing) return;
					updated = { ...existing, ...patch };
				}

				set((state) => ({
					rooms: state.rooms.map((room) => (room.id === id ? updated : room)),
				}));
			},

			deleteRoom: async (id) => {
				if (useAuthStore.getState().user) {
					await apiRequest(`/api/rooms/${id}`, {
						method: "DELETE",
						credentials: "include",
						errorMessage: "Failed to delete room",
					}).catch((error) => {
						console.error("Failed to delete room:", error);
						throw error;
					});
				}

				set((state) => ({ rooms: removeRoom(state.rooms, id) }));
				// Keep local tenant assignments in sync; the server has no FK cascade.
				useTenantsStore.getState().unassignByRoomId(id);
			},

			clearStore: () =>
				set({
					rooms: [],
					allRoomsStatus: "idle",
					propertyRoomsRequest: null,
					roomRequest: null,
				}),

			getRoomById: (id) => get().rooms.find((room) => room.id === id),
		}),
		{ name: "rooms" },
	),
);
