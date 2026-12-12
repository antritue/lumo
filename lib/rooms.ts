import { MAX_BULK_ROOM_COUNT } from "@/lib/constants";

const PLAIN_NUMBER = /^\d+$/;

/**
 * The next room number: the highest plain-number name plus one, or 1 when the
 * property has no numeric names. Prefixed names like "Room 101" are ignored.
 */
export function getNextRoomNumber(names: string[]): number {
	let highest = 0;

	for (const name of names) {
		const trimmed = name.trim();
		if (!PLAIN_NUMBER.test(trimmed)) continue;

		const value = Number.parseInt(trimmed, 10);
		if (value > highest) {
			highest = value;
		}
	}

	return highest + 1;
}

/** Parses the bulk room count input; null when it is not a valid bulk count. */
export function parseBulkCount(value: string): number | null {
	const trimmed = value.trim();
	if (!PLAIN_NUMBER.test(trimmed)) return null;

	const count = Number.parseInt(trimmed, 10);
	if (count < 1 || count > MAX_BULK_ROOM_COUNT) return null;

	return count;
}
