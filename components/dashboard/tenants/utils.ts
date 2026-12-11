import {
	isScopedRequestFailed,
	isScopedRequestLoading,
	type ScopedRequest,
} from "@/lib/store/request-state";
import type { Tenant } from "./types";

export type RoomTenantState =
	| { type: "loading" }
	| { type: "failed" }
	| { type: "vacant" }
	| { type: "occupied"; tenant: Tenant };

const nameCollator = new Intl.Collator(undefined, { sensitivity: "base" });
const naturalCollator = new Intl.Collator(undefined, {
	numeric: true,
	sensitivity: "base",
});

export function compareNames(a: string, b: string): number {
	return nameCollator.compare(a, b);
}

export function compareNatural(a: string, b: string): number {
	return naturalCollator.compare(a, b);
}

export function getTenantByRoomId(
	tenants: Tenant[],
	roomId: string | null,
): Tenant | undefined {
	if (!roomId) return undefined;
	return tenants.find((tenant) => tenant.roomId === roomId);
}

export function getRoomTenantState(
	tenants: Tenant[],
	request: ScopedRequest | null,
	roomId: string,
): RoomTenantState {
	const tenant = getTenantByRoomId(tenants, roomId);
	if (tenant) return { type: "occupied", tenant };
	if (isScopedRequestLoading(request, roomId)) return { type: "loading" };
	if (isScopedRequestFailed(request, roomId)) return { type: "failed" };
	return { type: "vacant" };
}

export function getTenantSearchText(
	tenant: Tenant,
	roomName: string | null,
	propertyName: string | null,
): string {
	return [
		tenant.fullName,
		tenant.phone ?? "",
		tenant.email ?? "",
		roomName ?? "",
		propertyName ?? "",
	]
		.join(" ")
		.toLowerCase();
}
