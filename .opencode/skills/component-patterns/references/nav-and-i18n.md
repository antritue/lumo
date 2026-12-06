# Navigation and i18n Configuration

Load this file when adding nav entries or translations for a new feature.

## Nav config (`components/dashboard/layout/nav-config.ts`)

```typescript
import { Blocks } from "lucide-react";

export const navItems = [
	// existing items...
	{
		href: "/dashboard/<feature>",
		icon: Blocks,
		labelKey: "<feature>",
		activeMatch: ["/dashboard/<feature>"],
	},
];
```

## i18n (`messages/en.json` and `messages/vi.json`)

Under `app.<feature>`:

```json
"app": {
  "<feature>": {
    "emptyTitle": "...",
    "emptySubtitle": "...",
    "listTitle": "...",
    "addButton": "...",
    "addAnother": "...",
    "editTitle": "...",
    "saveButton": "...",
    "deleteTitle": "...",
    "deleteMessage": "...",
    "deleteConfirm": "...",
    "cancel": "...",
    "edit": "...",
    "delete": "...",
    "errors": {
      "create": { "title": "...", "description": "..." },
      "update": { "title": "...", "description": "..." },
      "delete": { "title": "...", "description": "..." }
    }
  }
}
```

Add sidebar label under `app.sidebar`:

```json
"sidebar": {
  "<feature>": "<Feature>"
}
```

## Mobile bottom bar

Every `navItems` entry renders in the mobile bottom bar (`mobile-nav.tsx`), which
divides its width equally between the items, so adding an entry never changes the
layout code. Labels truncate to fit, and `aria-label` keeps the full label for
screen readers.

When the sidebar label is too long to read in a narrow tab, add a `shortLabelKey`
to the item and the matching key under `app.sidebar` in both messages files:

```json
"sidebar": {
  "<feature>": "<Long Label>",
  "<feature>Short": "<Short>"
}
```

The bar stays legible up to about five items. Past that, add an overflow tab
(e.g. a "More" entry opening a sheet) or switch to icon-only tabs, rather than
widening the bar or shrinking the labels further.
