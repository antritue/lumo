import { describe, expect, it } from "vitest";
import type { Tenant } from "./types";
import {
	compareNatural,
	getRoomTenantState,
	getTenantByRoomId,
	getTenantSearchText,
} from "./utils";

describe("compareNatural", () => {
	it("orders numbered rooms naturally", () => {
		expect(["Room 10", "Room 2", "Room 1"].sort(compareNatural)).toEqual([
			"Room 1",
			"Room 2",
			"Room 10",
		]);
	});
});

describe("getTenantByRoomId", () => {
	const tenant: Tenant = {
		id: "1",
		userId: "",
		roomId: "room-1",
		fullName: "Anh Nguyen",
		phone: null,
		email: null,
		notes: null,
	};

	it("returns the tenant assigned to the room", () => {
		expect(getTenantByRoomId([tenant], "room-1")).toBe(tenant);
	});

	it("returns undefined when no tenant is assigned to the room", () => {
		expect(getTenantByRoomId([tenant], "room-2")).toBeUndefined();
	});

	it("returns undefined for a null room id", () => {
		expect(getTenantByRoomId([tenant], null)).toBeUndefined();
	});
});

describe("getRoomTenantState", () => {
	const tenant: Tenant = {
		id: "1",
		userId: "",
		roomId: "room-1",
		fullName: "Anh Nguyen",
		phone: null,
		email: null,
		notes: null,
	};

	it("returns the tenant assigned to the room", () => {
		expect(getRoomTenantState([tenant], null, "room-1")).toEqual({
			type: "occupied",
			tenant,
		});
	});

	it("returns loading while the room tenant is loading", () => {
		expect(
			getRoomTenantState([], { id: "room-1", status: "loading" }, "room-1"),
		).toEqual({ type: "loading" });
	});

	it("returns failed when the room tenant fetch failed", () => {
		expect(
			getRoomTenantState([], { id: "room-1", status: "failed" }, "room-1"),
		).toEqual({ type: "failed" });
	});

	it("returns vacant when the room has no tenant", () => {
		expect(getRoomTenantState([], null, "room-1")).toEqual({ type: "vacant" });
	});
});

describe("getTenantSearchText", () => {
	it("includes name, contact, room, and property", () => {
		const text = getTenantSearchText(
			{
				id: "1",
				userId: "",
				roomId: "room-1",
				fullName: "Anh Nguyen",
				phone: "0901 234 567",
				email: "anh@example.com",
				notes: null,
			},
			"Room 101",
			"Vinhomes Central Park",
		);

		expect(text).toContain("anh nguyen");
		expect(text).toContain("0901 234 567");
		expect(text).toContain("anh@example.com");
		expect(text).toContain("room 101");
		expect(text).toContain("vinhomes central park");
	});
});
