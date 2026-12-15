# Promo Video (Remotion)

The marketing hero section features a generated promo video built with [Remotion](https://remotion.dev). The source lives in `remotion/`, separate from the Next.js app.

---

## Compositions

| ID         | Component           | Duration           | Description                                             |
| ---------- | ------------------- | ------------------ | ------------------------------------------------------- |
| `Motion`   | `motion/Motion.tsx` | 26.2s (786 frames) | Full video (English) — kinetic type + UI cards          |
| `MotionVi` | `motion/Motion.tsx` | 26.2s (786 frames) | Full video (Vietnamese) — same timeline, `locale: "vi"` |

Both compositions share one timeline in `remotion/motion/timeline.ts`. The track runs at 109.97 BPM, so one beat is 16.368 frames at 30fps and **every cut sits on a whole beat** — scene lengths are counted in beats, not frames.

| Time            | Scene   | Beats | Beat                                            |
| --------------- | ------- | ----- | ----------------------------------------------- |
| 0.00 to 3.27s   | Hook    | 6     | "Rent tracking, made simple."                   |
| 3.27 to 7.10s   | Problem | 7     | "Still tracking rent in spreadsheets?"          |
| 7.10 to 12.53s  | Board   | 10    | Overview card; click turns a Pending badge Paid |
| 12.53 to 17.47s | History | 9     | Room 101 month grid fills in                    |
| 17.47 to 21.83s | Pricing | 8     | Free plan card                                  |
| 21.83 to 26.20s | Outro   | 8     | Lumo lockup and Launch App button               |

Copy for both locales lives in `remotion/motion/copy.ts`; colors and frame size in `tokens.ts`, the beat grid in `timeline.ts`; scenes in `scenes.tsx`, the dashboard boards in `board.tsx`, and the display pieces in `chrome.tsx`.

---

## Static Assets

Audio lives in `remotion/public/` — excluded from the Next.js build (not served to users) but available at Remotion render time via `setPublicDir` in `remotion.config.ts`.

| File                              | Purpose                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `remotion/public/audio/music.mp3` | Background music — CC BY 4.0 (see `music.LICENSE.txt`): Sascha Ende, ende.app |
| `remotion/public/audio/click.ogg` | Click accent on the Pending → Paid beat                                       |

Rendered output lives in Next's `public/` and is served to users:

| File                        | Purpose                                  |
| --------------------------- | ---------------------------------------- |
| `public/promo.mp4`          | Final video (English, h264 + aac)        |
| `public/promo-thumb.jpg`    | Poster frame (English, settled board)    |
| `public/promo-vi.mp4`       | Final video (Vietnamese, h264 + aac)     |
| `public/promo-vi-thumb.jpg` | Poster frame (Vietnamese, settled board) |

---

## Commands

```bash
npm run remotion:studio      # Preview in browser
npm run remotion:render:en   # Render English promo.mp4 + poster thumb to public/
npm run remotion:render:vi   # Render Vietnamese promo-vi.mp4 + poster thumb to public/
npm run remotion:render      # Render both locales
```

---

## Updating the Video

1. Edit scenes in `remotion/motion/scenes.tsx`, boards in `board.tsx`, display pieces in `chrome.tsx`, copy in `remotion/motion/copy.ts`, or timing in `remotion/motion/timeline.ts`
2. Preview changes with `npm run remotion:studio` (use the `Motion` / `MotionVi` compositions)
3. Re-render with `npm run remotion:render`
4. Commit the source changes and the updated promo assets in `public/` (`promo.mp4`, `promo-thumb.jpg`, `promo-vi.mp4`, `promo-vi-thumb.jpg`)
