export class HttpError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.name = "HttpError";
		this.status = status;
	}
}

interface ApiRequestInit extends RequestInit {
	errorMessage: string;
}

export async function apiRequest<T = void>(
	path: string,
	{ errorMessage, ...init }: ApiRequestInit,
): Promise<T> {
	const res = await fetch(path, init);

	if (!res.ok) {
		throw new HttpError(errorMessage, res.status);
	}

	// 204 responses have no body: res.json() would reject.
	if (res.status === 204) return undefined as T;

	return (await res.json()) as T;
}
