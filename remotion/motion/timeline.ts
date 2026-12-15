// The bundled track is 109.97 BPM (measured from the file), so one beat is
// 16.368 frames at 30fps. Every cut sits on a whole beat — that is what keeps
// the scene changes in rhythm with the music, and why scene lengths are counted
// in beats rather than frames.
const BEAT = 16.368;

const cut = (beats: number): number => Math.round(beats * BEAT);

export const SCENES = {
	hook: { from: cut(0), to: cut(6) },
	problem: { from: cut(6), to: cut(13) },
	// Board and History carry the product demo, so they get the most beats.
	board: { from: cut(13), to: cut(23) },
	history: { from: cut(23), to: cut(32) },
	pricing: { from: cut(32), to: cut(40) },
	outro: { from: cut(40), to: cut(48) },
} as const;

// The simulated click on Room 201's Pending badge, on beat 18 — halfway through
// the board scene, so the cursor has time to travel before it lands.
export const CLICK_FRAME = cut(18);
