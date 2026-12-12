import { describe, expect, it } from "vitest";
import { getNextRoomNumber, parseBulkCount } from "./rooms";

describe("getNextRoomNumber", () => {
	it("returns 1 when there are no rooms", () => {
		expect(getNextRoomNumber([])).toBe(1);
	});

	it("continues after the highest plain-number name", () => {
		expect(getNextRoomNumber(["1", "2", "10"])).toBe(11);
	});

	it("ignores prefixed names", () => {
		expect(getNextRoomNumber(["Room 101", "P.102"])).toBe(1);
	});

	it("ignores non-numeric names and trims numbers", () => {
		expect(getNextRoomNumber(["Master Bedroom", " 4 ", "7A"])).toBe(5);
	});
});

describe("parseBulkCount", () => {
	it("accepts integers from 1 to 10", () => {
		expect(parseBulkCount("1")).toBe(1);
		expect(parseBulkCount("10")).toBe(10);
	});

	it("rejects empty, zero, and out-of-range values", () => {
		expect(parseBulkCount("")).toBeNull();
		expect(parseBulkCount("0")).toBeNull();
		expect(parseBulkCount("11")).toBeNull();
	});

	it("rejects non-digit values", () => {
		expect(parseBulkCount("5.5")).toBeNull();
		expect(parseBulkCount("-3")).toBeNull();
		expect(parseBulkCount("abc")).toBeNull();
	});
});
