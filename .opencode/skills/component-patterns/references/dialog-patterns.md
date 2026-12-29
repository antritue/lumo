# Dialog Patterns

Load this file when creating, editing, or reviewing any dialog under `components/dashboard/` or `components/shared/`.

The goal is one predictable behavior contract while preserving the app's existing dialog CSS. Reuse the existing CSS classes first; do not redesign the shell, header alignment, field spacing, or action row.

## Shared primitives

| Primitive                                                                     | Path                                         | Use                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription` | `components/ui/dialog.tsx`                   | Base shell. `DialogContent` handles container focus (`tabIndex={-1}`, `onOpenAutoFocus`) and localized `closeDialog` label. Base CSS stays `w-full max-w-md`, `p-6 gap-4`, `DialogHeader` stays `flex flex-col space-y-2 text-center`. |
| `DialogFormField`                                                             | `components/shared/dialog-form-field.tsx`    | Single-control field: label + optional suffix + `mt-2` control spacing + error message with `aria-describedby`/`aria-invalid`. Error element defaults to `${id}-error`; override `errorId` only for legacy ids.                        |
| `DialogFormGroup`                                                             | `components/shared/dialog-form-group.tsx`    | Grouped controls: `fieldset`/`legend` with matching label typography and optional `radiogroup` role + `aria-labelledby`.                                                                                                               |
| `DialogActions`                                                               | `components/shared/dialog-actions.tsx`       | Split actions: `flex gap-3`, two `size="lg"` `flex-1` buttons, shared spinner/pending label/`aria-busy`. Primary is `type="submit"` by default or `primaryType="button"` for confirmations.                                            |
| `ConfirmDialog`                                                               | `components/shared/confirm-dialog.tsx`       | Confirmation/destructive dialogs: centered inline icon + title, message, optional warning/children, `DialogActions`, `useDialogSubmission` guard, sibling `ErrorDialog`.                                                               |
| `OutcomeDialogContent`                                                        | `components/shared/outcome-dialog.tsx`       | Outcome body: 48px icon badge, centered title/description, single full-width action. Reuse inside a dialog with an in-shell success state.                                                                                             |
| `OutcomeDialog`                                                               | `components/shared/outcome-dialog.tsx`       | Standalone centered outcome dialog wrapping `OutcomeDialogContent` in a `Dialog`.                                                                                                                                                      |
| `ErrorDialog`                                                                 | `components/shared/error-dialog.tsx`         | Localized error outcome built on `OutcomeDialog`; destructive Close; render as sibling of the parent dialog.                                                                                                                           |
| `useDialogSubmission`                                                         | `components/shared/use-dialog-submission.ts` | Owns mutation pending state, guarded `handleOpenChange`, and `execute` (success close by default, `onError`, guaranteed reset). Accepts `useDialogSubmission(open, onOpenChange, { onClose })`.                                        |

## Dialog types and layout

- **Form / task** (`Upsert*Dialog`, feedback form): title centered via the existing `DialogHeader`; left-aligned fields; existing outer spacing (`space-y-4`/`5`/`6`) and inner groups preserved.
- **Confirmation / destructive** (`Delete*Dialog`, `DeactivateTenantDialog`, `DeleteAccountDialog`): centered inline title icon + title in `flex items-center justify-center gap-2`. Default icon is the amber `AlertTriangle`; pass `icon` when the dialog already used another icon (deactivate uses muted `UserMinus`).
- **Status / outcome** (`ErrorDialog`, `PaymentConfirmedDialog`, feedback success): centered 48px badge (`AlertCircle` destructive for error, `CircleCheck` primary for success), centered title + description, one full-width action. `ErrorDialog` keeps its destructive Close; success dialogs use the default close action. Dialogs with an in-shell success state (feedback) switch only the `DialogContent` body to `OutcomeDialogContent` instead of swapping dialog roots.
- **Checkout exception** (`PrepaidBillingDialog`): keeps its wide `sm:max-w-176` shell, existing padding/height/header classes, and Cancel-order footer. Do not force it into `ConfirmDialog` or `OutcomeDialog`.

Rules:

- Keep the top-right close button on every dialog; its label comes from `app.shared.dialog.closeDialog` so it stays distinct from a `Close` action button (`app.shared.dialog.close`).
- Preserve each dialog's existing widths/heights (`PrepaidBillingDialog`, `UpsertRentPaymentDialog`, `FeedbackDialog`, `PaymentConfirmedDialog`) instead of inventing a new width per dialog.
- Center every dialog title, including confirmation titles with an inline icon. Do not add horizontal padding to `DialogHeader` or left-align titles.

## Pending and dismissal

- Mutations keep dialog content visible. Disable fields/buttons, show an inline spinner + pending label in the action button (`Loader2` at `size-4`, no `mr-2`), and set `aria-busy` on `DialogContent`.
- Do not replace the whole dialog body with a centered `Loader2 py-8`.
- Use `useDialogSubmission(open, onOpenChange, { onClose })` in every dialog with a mutation: pass its `handleOpenChange` to `Dialog` and Cancel, and run mutations through `execute` so Escape, overlay click, X, and Cancel cannot dismiss while submitting and `isSubmitting` always resets.
- Pending labels live in `app.shared.dialog` (`adding`, `saving`, `deleting`, `deactivating`, etc.) or the feature namespace where already established.
- Do not autofocus inputs or buttons; focus starts on the dialog container.

## Actions

- Form actions use `DialogActions`: primary submit + outline Cancel, both `type="button"` except submit, `size="lg"`, `flex-1`, inside `flex gap-3`. Do not add mobile stacking unless the whole app's dialog actions change.
- Confirmations: confirm button keeps the dialog's existing variant (`destructive` for deletes, default for `DeactivateTenantDialog`) and label; Cancel is `variant="outline"`.
- Status: one full-width action (`w-full`, default button size); `ErrorDialog` passes `actionVariant="destructive"`.
- Status/feedback success dismisses; do not make its primary action reset/reopen the form.

## Fields and spacing

- `DialogFormField` wraps a single-control field: `div.space-y-2`, label `text-sm font-medium`, optional suffix `ml-1 font-normal text-muted-foreground` as `(optional)`, control wrapper preserving the `mt-2` label-to-input gap, and error `text-xs text-destructive`.
- `DialogFormGroup` wraps grouped controls (radio groups, checkbox groups) with `fieldset` + `legend#legendId` at `text-sm font-medium`, and renders children inside a wrapper with `contentClassName`; pass `role="radiogroup"` with `legendId` to wire `aria-labelledby`. Do not force grouped controls into `DialogFormField`.
- Keep each dialog's existing input sizing: property/room/service/tenant/rent-payment use `text-base h-12`; feedback uses the base `Input` and `Textarea` (`rows={5}`). Keep existing compact service-charge classes (`text-[11px]`, `h-9`).
- Keep existing textarea sizing per dialog (room `min-h-25 rows={4} resize-none`, tenant `min-h-20 rows={3} resize-none`, feedback `rows={5}`).
- Keep existing radio/checkbox classes; do not add `accent-primary` where it was not already used unless intentionally standardizing with the whole app.
- Keep existing form outer spacing and inner group spacing; fix field label-to-control gaps through `DialogFormField`, not ad-hoc margins per dialog.

## Errors, copy, and accessibility

- Render `ErrorDialog` as a sibling of the parent dialog inside a fragment, never nested inside `DialogContent`.
- `DialogDescription` describes the dialog; do not render hidden duplicates of the title. Confirmations use visible message copy; status dialogs show centered supporting text.
- Use the existing warning style only where the dialog already used it; preserve inline notes in the message when they were not warnings.
- Every visible string, default, pending label, and confirmation instruction belongs in both `messages/en.json` and `messages/vi.json`.
- `DeleteAccountDialog` keeps the literal token `DELETE`, matches trimmed/case-insensitively, uses `autoComplete="off"`, and links the instruction with `aria-describedby`.
- Form validation errors use `aria-invalid` + `aria-describedby` pointing at the error element; prefer `DialogFormField`'s default `${id}-error` id and derive any caller-side `aria-describedby` from the same value.
