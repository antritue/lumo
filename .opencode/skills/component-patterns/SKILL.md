---

name: component-patterns
description: >
Use this skill when creating new dashboard components, pages, stores, dialogs,
or item cards under components/dashboard/ or app/dashboard/ — even if the user
doesn't explicitly say "Zustand" or "component." Covers the Zustand request-state
pattern (collection status + scoped per-id requests), page state machine (4
branches, single return), upsert/delete dialog pattern, inline vs kebab action
conventions, and directory structure.
---

# Component Patterns

Follow these patterns when creating new components in the dashboard. Study an existing feature (`properties/`, `rooms/`) before building.

## Directory structure

```
components/dashboard/<feature>/
  types.ts              — domain interfaces
  store.ts              — Zustand store with devtools
  <feature>-list.tsx    — list component (owns CRUD dialog state)
  <feature>-item.tsx    — single card/row
  upsert-<feature>-dialog.tsx — combined add/edit dialog
  delete-<feature>-dialog.tsx — delete confirmation
  empty-state.tsx       — first-use state
  <feature>-list-skeleton.tsx  — loading skeleton wrapper
  <feature>-card-skeleton.tsx  — single card skeleton (card lists only)
  utils.ts              — optional pure helpers + co-located test
  *.test.tsx / *.test.ts       — co-located tests

app/dashboard/<feature>/
  page.tsx              — page (or child route)
```

## Types (`types.ts`)

Plain interfaces. IDs are `string`. Use union types for enums. Optional fields with `?`.

```typescript
export interface Item {
	id: string;
	userId: string;
	name: string;
	createdAt?: string;
	updatedAt?: string;
}
```

## Store (`store.ts`)

Use Zustand with devtools. Request lifecycle comes from the shared model in `lib/store/request-state.ts` — do not add ad-hoc loading/failure booleans.

- Collection fetches use `itemsStatus: LoadStatus` (`"idle" | "loading" | "loaded" | "failed"`). Guard on `loading`/`loaded`, set `loading`, then `loaded` on success or `failed` on error.
- Per-id fetches use a single `ScopedRequest | null` (`{ id, status }`) instead of separate `fetchingId` + `failedId` fields. Consumers derive with `isScopedRequestLoading(request, id)` / `isScopedRequestFailed(request, id)`.
- Stores with multiple independent scoped fetches keep one request field each (e.g. `paymentsRequest`, `chargesRequest`).
- Use `apiRequest` from `lib/api/http.ts` for all API calls. It throws `HttpError` (with `status`) on non-2xx, and returns `undefined` for a `204` without reading a body — delete endpoints need no special handling.
- Keep explicit flags only for mutations that need them (e.g. `isCheckoutLoading`); never overload fetch lifecycle flags for mutations.
- `clearStore` resets data and lifecycle to `idle` / `null`.

**Load `references/store-template.md` for the full store code with all CRUD operations and variant patterns (scoped requests, seed defaults).**

## Page state machine (`page.tsx`)

Every page follows an if/else pattern with a single return — the page title renders once outside all branches.

`EmptyState` owns the first-use state and its add dialog; the list handles only non-empty states, including filtered no-results.

**Load `references/page-and-dialog-templates.md` for the full page.tsx template.**

## List + Dialog pattern

The list component manages all CRUD dialog state (isAdding, editingItem, deletingItem).

For tabs, search, paging, or filtered-empty states, split into `-toolbar`, `-list-table`, `-list-pagination`, and `-filter-empty`; put filtering/sorting in a tested `select-visible-<feature>s.ts`.

**Load `references/page-and-dialog-templates.md` for ItemList and detail panel templates.**

## Dialogs

Reuse the existing dialog CSS and shared primitives before writing a new dialog:

- `DialogContent`/`DialogHeader` shell (`components/ui/dialog.tsx`): keep the centered `DialogHeader` base and existing widths/heights. Do not add `px-10` or left-align form titles.
- `DialogFormField` (`components/shared/dialog-form-field.tsx`): single-control field with label + optional suffix + `mt-2` control gap + error/ARIA wiring. Preserve each form's existing outer spacing and field sizing. Error element defaults to `${id}-error`; override `errorId` only for legacy ids.
- `DialogFormGroup` (`components/shared/dialog-form-group.tsx`): grouped controls (radio/checkbox groups) with `fieldset` + `legend`, matching label typography, and optional `role="radiogroup"` + `aria-labelledby`.
- `DialogActions` (`components/shared/dialog-actions.tsx`): `flex gap-3`, `size="lg"`, `flex-1` primary + outline Cancel with shared spinner/pending label/`aria-busy`. Primary is a submit button by default or a button action for confirmations.
- `ConfirmDialog` (`components/shared/confirm-dialog.tsx`): confirmations/destructive dialogs with centered inline icon + title, message, optional warning/children, `DialogActions`, submission guard, and sibling `ErrorDialog`.
- `OutcomeDialogContent` (`components/shared/outcome-dialog.tsx`): centered outcome body with 48px badge and one full-width action, reusable inside a dialog with an in-shell success state. `OutcomeDialog` wraps it standalone; `ErrorDialog` (`components/shared/error-dialog.tsx`) builds a localized error outcome on it.
- `useDialogSubmission` (`components/shared/use-dialog-submission.ts`): `useDialogSubmission(open, onOpenChange, { onClose })` owns pending state, guarded `handleOpenChange`, and `execute` (success close by default, `onError`, guaranteed reset). While submitting, keep content visible, disable fields/buttons, show an inline spinner + pending label, set `aria-busy`, and block Escape/overlay/X/Cancel dismissal. Do not swap the body for a centered loader.
- Render `ErrorDialog` as a sibling of the parent dialog, never nested inside `DialogContent`.
- Localize every default, pending label, and confirmation instruction in `messages/en.json` and `messages/vi.json`.

**Load `references/dialog-patterns.md` for the full dialog contract (types, icons, widths, fields, pending behavior, and accessibility).**

## Item component

A self-contained card. Action buttons follow one of two patterns:

**A) Inline action buttons** — for items where all interaction happens on the card (e.g. services):

- `<Button variant="ghost" size="icon">` with `Pencil`/`Trash2` icons
- Callbacks use `e.stopPropagation(); e.preventDefault()`
- Wrap in `<div className="flex items-center gap-2 shrink-0">`

**B) Kebab menu** — for items that link to detail pages (e.g. rooms, rent payments):

- `<Popover>` with `<PopoverTrigger>` + `<PopoverContent align="end" className="w-36 p-1.5">`
- Trigger: `<button>` with `<MoreHorizontal className="h-4 w-4" />`, 7x7 rounded-md, hover:bg-muted
- `onClick={(e) => e.stopPropagation()}` on trigger to avoid parent link handlers
- Gate with `{(onEdit || onDelete) && <Popover>...</Popover>}`

Use `Card`, `CardHeader`, `CardContent` from `@/components/ui/card`. For collapsible content, use `ChevronDown`/`ChevronRight` toggle. Skeleton mirrors card layout with `animate-shimmer`.

## Navigation

**Load `references/nav-and-i18n.md` for the nav-config entry and i18n template.**

## Common mistakes

- **Using multiple `return` statements** in page.tsx instead of if/else with `let content`
- **Naming list/item components** — use `<Feature>List` and `<Feature>Item`
- **Gating on `!user` for empty state** — empty state triggers on `items.length === 0`, not auth status
- **Using the full store object** as a selector instead of individual values → re-renders
- **Missing `e.stopPropagation()`** on edit/delete buttons inside clickable cards
- **Not resetting form state** on dialog open → stale data from previous edit
- **Left-aligning dialog titles** — center every title, including confirmation titles with an inline icon
- **Redesigning dialog CSS** — keep the existing shell/header/field/action classes instead of inventing new padding, widths, or alignments
- **Swapping dialog content for a centered loader** while submitting → keep content visible with inline button pending state
- **Nesting `ErrorDialog`** inside `DialogContent` instead of rendering it as a sibling
- **Not importing `useTranslations` correctly** — use `useTranslations("app.<feature>")`
- **Forgetting the Vietnamese translation** in `messages/vi.json`

## Example: complete new feature checklist

1. [ ] Create `components/dashboard/<feature>/types.ts` with interfaces
2. [ ] Create `components/dashboard/<feature>/store.ts` with Zustand + devtools
3. [ ] Create `app/dashboard/<feature>/page.tsx` with if/else pattern
4. [ ] Create `components/dashboard/<feature>/empty-state.tsx`
5. [ ] Create `components/dashboard/<feature>/<feature>-list-skeleton.tsx` (+ `-card-skeleton.tsx` for card lists)
6. [ ] Create `components/dashboard/<feature>/<feature>-list.tsx`
7. [ ] Create `components/dashboard/<feature>/<feature>-item.tsx`
8. [ ] Create `components/dashboard/<feature>/upsert-<feature>-dialog.tsx`
9. [ ] Create `components/dashboard/<feature>/delete-<feature>-dialog.tsx`
10. [ ] Add nav entry in `components/dashboard/layout/nav-config.ts`
11. [ ] Add translations in `messages/en.json` and `messages/vi.json`
12. [ ] Verify: `npx tsc --noEmit` + `npx biome check .`
