# Store Template

Load this file when implementing a Zustand store for a new feature.

```typescript
import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { apiRequest } from "@/lib/api/http";
import {
	isScopedRequestLoading,
	type LoadStatus,
	type ScopedRequest,
} from "@/lib/store/request-state";
import type { Item } from "./types";

interface ItemsState {
	items: Item[];
	itemsStatus: LoadStatus; // collection request lifecycle
	itemRequest: ScopedRequest | null; // current item-by-id request

	fetchItems: () => Promise<void>;
	fetchItemById: (id: string) => Promise<void>;
	createItem: (/* fields */) => Promise<void>;
	updateItem: (id: string /* fields */) => Promise<void>;
	deleteItem: (id: string) => Promise<void>;
	clearStore: () => void;
}

export const useItemsStore = create<ItemsState>()(
	devtools(
		(set, get) => ({
			items: [],
			itemsStatus: "idle",
			itemRequest: null,

			fetchItems: async () => {
				const user = useAuthStore.getState().user;
				const { itemsStatus } = get();
				if (!user || itemsStatus === "loading" || itemsStatus === "loaded")
					return;

				set({ itemsStatus: "loading" });
				try {
					const items = await apiRequest<Item[]>("/api/items", {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch items",
					});
					set({ items, itemsStatus: "loaded" });
				} catch (error) {
					console.error("Failed to fetch items:", error);
					set({ itemsStatus: "failed" });
					throw error;
				}
			},

			fetchItemById: async (id) => {
				const user = useAuthStore.getState().user;
				if (!user || isScopedRequestLoading(get().itemRequest, id)) return;

				set({ itemRequest: { id, status: "loading" } });
				try {
					const item = await apiRequest<Item>(`/api/items/${id}`, {
						method: "GET",
						credentials: "include",
						errorMessage: "Failed to fetch item",
					});
					set((state) => ({
						items: state.items.some((i) => i.id === item.id)
							? state.items.map((i) => (i.id === item.id ? item : i))
							: [...state.items, item],
						itemRequest: null,
					}));
				} catch (error) {
					console.error("Failed to fetch item:", error);
					set({ itemRequest: { id, status: "failed" } });
					throw error;
				}
			},

			createItem: async (/* fields */) => {
				const user = useAuthStore.getState().user;
				if (user) {
					const data = await apiRequest<Item>("/api/items", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(/* fields */),
						credentials: "include",
						errorMessage: "Failed to create item",
					});
					set((state) => ({ items: [...state.items, data] }));
				} else {
					set((state) => ({
						items: [...state.items, { id: crypto.randomUUID() /* fields */ }],
					}));
				}
			},

			updateItem: async (id /* fields */) => {
				const user = useAuthStore.getState().user;
				if (user) {
					const data = await apiRequest<Item>(`/api/items/${id}`, {
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(/* fields */),
						credentials: "include",
						errorMessage: "Failed to update item",
					});
					set((state) => ({
						items: state.items.map((i) => (i.id === id ? data : i)),
					}));
				} else {
					set((state) => ({
						items: state.items.map((i) =>
							i.id === id ? { ...i /* fields */ } : i,
						),
					}));
				}
			},

			deleteItem: async (id) => {
				const user = useAuthStore.getState().user;
				if (user) {
					await apiRequest(`/api/items/${id}`, {
						method: "DELETE",
						credentials: "include",
						errorMessage: "Failed to delete item",
					});
				}
				set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
			},

			clearStore: () =>
				set({ items: [], itemsStatus: "idle", itemRequest: null }),
		}),
		{ name: "items" },
	),
);
```

## Store variants

- **Scoped per-id fetch**: For child resources (rooms under a property, payments per room, one tenant per room), use `resourceRequest: ScopedRequest | null` and the `isScopedRequestLoading` / `isScopedRequestFailed` helpers. Never add separate `fetchingId` + `failedId` booleans.
- **Multiple scoped fetches**: Use one request field per independent resource (e.g. `paymentsRequest`, `chargesRequest`). They can be in flight at the same time.
- **Singleton fetch**: When there is no natural id (e.g. billing status), use a single `billingStatus: LoadStatus`.
- **Period-scoped fetch**: Use `overviewRequest: ScopedRequest | null` where `id` is the period, plus `hasOverviewFetched: boolean` if the page needs a separate "ever loaded" flag.
- **Selectors**: Always use individual selectors (`store((s) => s.items)`) to avoid re-renders.
- **Seed defaults**: Define a `SEEDED_ITEMS` constant. Seeding happens in two layers: (1) Supabase DB trigger on `auth.users` insert, (2) `fetchItems` uses the constant as in-memory mock data for unauth users. Page effect gates on `authLoading` instead of `user`.
