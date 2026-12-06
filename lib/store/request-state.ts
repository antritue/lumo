export type LoadStatus = "idle" | "loading" | "loaded" | "failed";

type RequestStatus = "loading" | "failed";

export interface ScopedRequest {
	id: string;
	status: RequestStatus;
}

export function isScopedRequestLoading(
	request: ScopedRequest | null,
	id: string,
): boolean {
	return request?.id === id && request.status === "loading";
}

export function isScopedRequestFailed(
	request: ScopedRequest | null,
	id: string,
): boolean {
	return request?.id === id && request.status === "failed";
}
