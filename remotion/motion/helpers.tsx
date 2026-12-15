import { Fragment } from "react";
import {
	AbsoluteFill,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from "remotion";
import { COLORS } from "./tokens";

export function ramp(
	frame: number,
	input: [number, number],
	output: [number, number],
	easing?: (t: number) => number,
): number {
	return interpolate(frame, input, output, {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
		easing,
	});
}

export const easeOut = (t: number): number => 1 - (1 - t) ** 3;

interface Word {
	text: string;
	accent?: boolean;
}

// Text wrapped in [[double brackets]] is drawn in the accent colour.
function wordsOf(text: string): Word[] {
	return text.split(/(\[\[.*?\]\])/).flatMap((part) => {
		const accent = part.startsWith("[[");
		const body = accent ? part.slice(2, -2) : part;
		return body
			.split(" ")
			.filter((word) => word.length > 0)
			.map((word) => ({ text: word, accent }));
	});
}

const revealStyle = (progress: number, accent: boolean) => ({
	display: "inline-block",
	opacity: progress,
	transform: `translateY(${(1 - progress) * 0.4}em)`,
	color: accent ? COLORS.primary : undefined,
});

const springAt = (frame: number, at: number, fps: number): number =>
	spring({
		frame: frame - at,
		fps,
		config: { damping: 26, stiffness: 180 },
	});

// A line rises and fades in as one cluster on a single spring. Words keep their
// own box only so a long line can still wrap; they all share the same progress,
// so every line in the video reveals at the same granularity.
export function RevealLine({ text, start }: { text: string; start: number }) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const progress = springAt(frame, start, fps);
	return (
		<>
			{wordsOf(text).map((word, i) => (
				<Fragment key={word.text}>
					{i > 0 ? " " : null}
					<span style={revealStyle(progress, Boolean(word.accent))}>
						{word.text}
					</span>
				</Fragment>
			))}
		</>
	);
}

// A skewed sage panel that sweeps across the frame, covering the cut at `at`.
export function Wipe({ at }: { at: number }) {
	const frame = useCurrentFrame();
	const span = 14;
	if (frame < at - span || frame > at + span) {
		return null;
	}
	const x =
		frame < at
			? ramp(frame, [at - span, at], [-130, 0], easeOut)
			: ramp(frame, [at, at + span], [0, 130], easeOut);
	return (
		<div
			style={{
				position: "absolute",
				top: -200,
				bottom: -200,
				left: "-30%",
				width: "160%",
				background: COLORS.primary,
				transform: `translateX(${x}%) skewX(-12deg)`,
			}}
		/>
	);
}

// Two slow, blurred colour fields behind everything, as in the reference.
export function Ambient() {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{ pointerEvents: "none" }}>
			<div
				style={{
					position: "absolute",
					left: -260 + Math.sin(frame / 120) * 80,
					top: -240 + Math.cos(frame / 150) * 60,
					width: 760,
					height: 760,
					borderRadius: "50%",
					background: "rgba(92,163,122,0.14)",
					filter: "blur(110px)",
				}}
			/>
			<div
				style={{
					position: "absolute",
					right: -280 + Math.cos(frame / 140) * 70,
					bottom: -260 + Math.sin(frame / 110) * 60,
					width: 840,
					height: 840,
					borderRadius: "50%",
					background: "rgba(230,172,153,0.22)",
					filter: "blur(120px)",
				}}
			/>
		</AbsoluteFill>
	);
}
