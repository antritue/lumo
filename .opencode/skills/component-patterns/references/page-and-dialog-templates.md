# Page, List, and Dialog Templates

Load this file when building page.tsx, list components, or dialogs for a new feature.

## Page state machine (`page.tsx`)

```typescript
"use client";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useAuthStore } from "@/components/dashboard/auth/store";
import { ErrorState } from "@/components/shared/error-state";

export default function ItemsPage() {
  const t = useTranslations("app.<feature>");
  const items = useItemsStore((s) => s.items);
  const itemsStatus = useItemsStore((s) => s.itemsStatus);
  const fetchItems = useItemsStore((s) => s.fetchItems);
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);

  useEffect(() => { if (user) fetchItems(); }, [user, fetchItems]);

  let content: React.JSX.Element;
  if (itemsStatus === "failed") {
    content = <ErrorState onRetry={fetchItems} />;
  } else if (itemsStatus !== "loaded" && (user || authLoading)) {
    content = <ItemListSkeleton />;
  } else if (items.length === 0) {
    content = <EmptyState />;
  } else {
    content = <ItemList />;
  }

  return (
    <>
      <div className="flex items-center pb-4 sm:pb-5 border-b border-border">
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">
          {t("listTitle")}
        </h1>
      </div>
      {content}
    </>
  );
}
```

## Scoped detail page

Detail pages derive loading/failure from the scoped request instead of separate flags:

```typescript
import {
	isScopedRequestFailed,
	isScopedRequestLoading,
} from "@/lib/store/request-state";

const itemRequest = useItemsStore((s) => s.itemRequest);
const isLoading = isScopedRequestLoading(itemRequest, itemId);
const fetchFailed = isScopedRequestFailed(itemRequest, itemId);
```

For a collection-backed page that also has a per-id request (e.g. rooms under a property), keep the collection `status` for the list and the scoped request for the child resource.

## Empty state (`empty-state.tsx`)

```typescript
export function EmptyState() {
  const t = useTranslations("app.<feature>");
  const createItem = useItemsStore((s) => s.createItem);
  const [isAdding, setIsAdding] = useState(false);

  return (
    <>
      <div className="flex flex-col items-center justify-center py-16 sm:py-20">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-secondary/50">
          <Icon className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="mb-2 text-xl font-semibold text-foreground sm:text-2xl">
          {t("emptyTitle")}
        </h2>
        <p className="mb-8 max-w-md text-center text-sm text-muted-foreground sm:text-base">
          {t("emptySubtitle")}
        </p>
        <Button onClick={() => setIsAdding(true)} size="lg">
          <Plus />
          {t("addButton")}
        </Button>
      </div>

      <UpsertDialog
        mode="add"
        open={isAdding}
        onOpenChange={setIsAdding}
        onSave={async (input) => createItem(input)}
      />
    </>
  );
}
```

## List + Dialog pattern

```typescript
export function ItemList() {
  const items = useItemsStore((s) => s.items);
  const createItem = useItemsStore((s) => s.createItem);
  const updateItem = useItemsStore((s) => s.updateItem);
  const deleteItem = useItemsStore((s) => s.deleteItem);

  const [isAdding, setIsAdding] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [deletingItem, setDeletingItem] = useState<Item | null>(null);

  const handleSave = (id, name, ...) => {
    if (id) return updateItem(id, ...);
    return createItem(...);
  };

  return (
    <>
      <div className="space-y-6">
        {items.map(item => <ItemCard key={item.id} item={item} onEdit={setEditingItem} onDelete={setDeletingItem} />)}
        <Button onClick={() => setIsAdding(true)} size="lg" className="w-full"><Plus /> Add</Button>
      </div>
      <UpsertDialog mode="add" open={isAdding} onOpenChange={setIsAdding} onSave={handleSave} />
      <UpsertDialog mode="edit" item={editingItem ?? undefined} open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)} onSave={handleSave} />
      <DeleteDialog item={deletingItem} open={!!deletingItem} onOpenChange={(open) => !open && setDeletingItem(null)} onDelete={deleteItem} />
    </>
  );
}
```

### Detail panel (split-view)

```typescript
export function ItemDetail({ item, onEdit, onDelete }: ItemDetailProps) {
  return (
    <div>
      <ItemHeader item={item} count={count} onEdit={onEdit} onDelete={onDelete} />
      <ItemChildSection itemId={item.id} />
    </div>
  );
}
```

Sub-sections are self-contained: own store, own dialog state, own fetch effect gated on parent ID. Parent shell is thin — no child CRUD state.

### Upsert dialog

```typescript
interface UpsertDialogProps {
	mode: "add" | "edit";
	item?: Item;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSave: (id: string | null /* fields */) => Promise<void>;
}
```

Key patterns:

- `useEffect` resets form when `open` changes — pre-fills from `item` (edit) or clears (add)
- Use `useDialogSubmission(open, onOpenChange, { onClose })`: pass `handleOpenChange` to `Dialog` and Cancel, and run the mutation through `execute` so success closes and `isSubmitting` always resets
- Single-control fields use `DialogFormField` (label, optional suffix, `mt-2` gap, error/ARIA with `${id}-error`); grouped controls use `DialogFormGroup` (`fieldset`/`legend`); preserve the existing outer spacing and field sizing
- Actions use `DialogActions` (`flex gap-3`, `size="lg"`, `flex-1` primary submit + outline Cancel)
- While submitting, keep content visible, disable controls, show the inline spinner + pending label, set `aria-busy`, and block dismissal
- Title: `const title = mode === "edit" ? t("editTitle") : t("addButton")`
- Pass `onError` to `execute` to open `<ErrorDialog>` as a sibling on failure, never inside `DialogContent`

### Delete dialog

```typescript
interface DeleteDialogProps {
	item: Item | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onDelete: (id: string) => Promise<void>;
}
```

Early return: `if (!item) return null;`

Use `ConfirmDialog` for the shell, inline icon + title, message, split actions, pending guard, and sibling `ErrorDialog`.

### Error dialog (shared)

```typescript
// components/shared/error-dialog.tsx (built on OutcomeDialog)
// Props: { open, onOpenChange, title?, description? }
// Render as a sibling inside a fragment, never nested in DialogContent.
```

**Load `references/dialog-patterns.md` for the complete dialog contract (types, header alignment, widths, icons, fields, pending behavior, and accessibility).**
