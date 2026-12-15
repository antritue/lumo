import { Sun } from "lucide-react";
import type { CSSProperties } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
	badgeCenter,
	MonthBoard,
	type MonthTile,
	OverviewBoard,
	type OverviewRow,
} from "./board";
import {
	Cursor,
	FreeCard,
	Headline,
	LaunchButton,
	LeftColumn,
	Lockup,
} from "./chrome";
import { useCopy } from "./copy";
import { easeOut, RevealLine, ramp } from "./helpers";
import { CLICK_FRAME, SCENES } from "./timeline";
import { COLORS, FONT } from "./tokens";

// Scene-local frames: each scene is mounted in a Sequence, so frame 0 is its first.

const centered: CSSProperties = {
	position: "absolute",
	inset: 0,
	display: "flex",
	flexDirection: "column",
	alignItems: "center",
	justifyContent: "center",
	fontFamily: FONT,
	color: COLORS.fg,
};

// Line one, then line two one cluster later. Both are whole lines, so the
// timing does not depend on how many words the translation uses.
const HOOK_LINE_ONE = 8;
const HOOK_LINE_TWO = 40;

export function HookScene(): React.ReactElement {
	const copy = useCopy();
	const frame = useCurrentFrame();
	const kicker = ramp(frame, [0, 14], [0, 1], easeOut);
	return (
		<AbsoluteFill style={centered}>
			<div
				style={{
					display: "flex",
					alignItems: "center",
					gap: 14,
					padding: "12px 26px",
					borderRadius: 999,
					background: "rgba(92,163,122,0.12)",
					color: COLORS.primary,
					fontSize: 30,
					fontWeight: 500,
					marginBottom: 56,
					opacity: kicker,
					transform: `translateY(${(1 - kicker) * 16}px)`,
				}}
			>
				<Sun size={28} />
				{copy.kicker}
			</div>
			<Headline size={150} tracking="-0.04em" leading={1.1} align="center">
				<div>
					<RevealLine text={copy.hook[0]} start={HOOK_LINE_ONE} />
				</div>
				<div>
					<RevealLine text={copy.hook[1]} start={HOOK_LINE_TWO} />
				</div>
			</Headline>
		</AbsoluteFill>
	);
}

// Line one, then the whole second line as one cluster. The struck word shares
// the muted word's beat so "bằng Excel?" arrives together.
const PROBLEM_LINE_ONE = 17;
const PROBLEM_LINE_TWO = 49;
// Five beats into the scene, so the strike lands on a beat and then holds long
// enough to be read before the wipe enters.
const STRIKE_FROM = 82;

export function ProblemScene(): React.ReactElement {
	const copy = useCopy();
	const frame = useCurrentFrame();
	const strike = ramp(
		frame,
		[STRIKE_FROM, STRIKE_FROM + 14],
		[0, 100],
		easeOut,
	);
	return (
		<AbsoluteFill style={centered}>
			<Headline size={128} tracking="-0.04em" leading={1.12} align="center">
				<div>
					<RevealLine text={copy.problem.top} start={PROBLEM_LINE_ONE} />
				</div>
				<div style={{ color: COLORS.muted }}>
					<RevealLine text={copy.problem.muted} start={PROBLEM_LINE_TWO} />{" "}
					<span style={{ position: "relative", display: "inline-block" }}>
						<RevealLine text={copy.problem.struck} start={PROBLEM_LINE_TWO} />
						<span
							style={{
								position: "absolute",
								left: 0,
								top: "52%",
								height: 14,
								width: `${strike}%`,
								borderRadius: 7,
								background: COLORS.accent,
							}}
						/>
					</span>
				</div>
			</Headline>
		</AbsoluteFill>
	);
}

const BOARD_LEFT = 800;
const BOARD_TOP = 150;
const CLICK = CLICK_FRAME - SCENES.board.from;
// Badge centre on Room 201's row, in frame coordinates.
const TARGET_X = BOARD_LEFT + badgeCenter(2).x;
const TARGET_Y = BOARD_TOP + badgeCenter(2).y;

export function BoardScene(): React.ReactElement {
	const copy = useCopy();
	const frame = useCurrentFrame();
	const paid = frame >= CLICK;
	const enter = ramp(frame, [0, 16], [0, 1], easeOut);
	const rx = ramp(frame, [0, 50], [16, 0], easeOut);
	const ry = ramp(frame, [0, 50], [-22, 0], easeOut);
	const lift = ramp(frame, [0, 50], [90, 0], easeOut);
	const press = interpolate(
		frame,
		[CLICK - 6, CLICK, CLICK + 10],
		[1, 0.86, 1],
		{ extrapolateLeft: "clamp", extrapolateRight: "clamp" },
	);
	const collected = ramp(
		frame,
		[CLICK, CLICK + 40],
		[8000000, 12500000],
		easeOut,
	);
	const pending = ramp(frame, [CLICK, CLICK + 40], [4500000, 0], easeOut);
	const rows: OverviewRow[] = [
		{ name: copy.roomName("101"), amount: 4200000, status: "paid" },
		{ name: copy.roomName("102"), amount: 3800000, status: "paid" },
		{
			name: copy.roomName("201"),
			amount: 4500000,
			status: paid ? "paid" : "pending",
			badgeScale: press,
		},
		{ name: copy.roomName("202"), amount: 3600000, status: "none" },
	];
	const cursorIn = ramp(frame, [40, 52], [0, 1]);
	const cursorOut = ramp(frame, [CLICK + 20, CLICK + 34], [1, 0]);
	const ring = ramp(frame, [CLICK, CLICK + 24], [0, 170], easeOut);
	const ringOpacity = ramp(frame, [CLICK, CLICK + 24], [0.7, 0]);
	return (
		<AbsoluteFill>
			<LeftColumn top={340} width={620}>
				<Headline size={90} leading={1.08}>
					<div>
						<RevealLine text={copy.board[0]} start={8} />
					</div>
					<div>
						<RevealLine text={copy.board[1]} start={20} />
					</div>
					<div style={{ color: COLORS.primary }}>
						<RevealLine text={copy.board[2]} start={40} />
					</div>
				</Headline>
			</LeftColumn>
			<div
				style={{
					position: "absolute",
					left: BOARD_LEFT,
					top: BOARD_TOP,
					opacity: enter,
					transform: `perspective(2400px) translateY(${lift}px) rotateX(${rx}deg) rotateY(${ry}deg)`,
				}}
			>
				<OverviewBoard
					rows={rows}
					collected={Math.round(collected)}
					pending={Math.round(pending)}
				/>
			</div>
			{frame >= CLICK && (
				<div
					style={{
						position: "absolute",
						left: TARGET_X,
						top: TARGET_Y,
						width: ring,
						height: ring,
						borderRadius: "50%",
						border: "6px solid rgba(92,163,122,0.5)",
						opacity: ringOpacity,
						transform: "translate(-50%, -50%)",
					}}
				/>
			)}
			<div style={{ opacity: cursorIn * cursorOut }}>
				<Cursor
					x={ramp(frame, [40, CLICK], [1800, TARGET_X - 2], easeOut)}
					y={ramp(frame, [40, CLICK], [900, TARGET_Y - 2], easeOut)}
					scale={press}
				/>
			</div>
		</AbsoluteFill>
	);
}

export function HistoryScene(): React.ReactElement {
	const copy = useCopy();
	const frame = useCurrentFrame();
	const enter = ramp(frame, [0, 16], [0, 1], easeOut);
	const lift = ramp(frame, [0, 22], [60, 0], easeOut);
	const tiles: MonthTile[] = copy.months.map((month, i) => ({
		month,
		status: i < 10 ? "paid" : i === 10 ? "pending" : "none",
		fill: ramp(frame, [8 + i * 6, 20 + i * 6], [0, 1], easeOut),
	}));
	return (
		<AbsoluteFill>
			<LeftColumn top={360} width={680}>
				<Headline size={96} leading={1.08}>
					<div>
						<RevealLine text={copy.history[0]} start={6} />
					</div>
					<div style={{ color: COLORS.primary }}>
						<RevealLine text={copy.history[1]} start={30} />
					</div>
				</Headline>
			</LeftColumn>
			<div
				style={{
					position: "absolute",
					left: 1000,
					top: 282,
					opacity: enter,
					transform: `translateY(${lift}px)`,
				}}
			>
				<MonthBoard roomName={copy.roomName("101")} tiles={tiles} />
			</div>
		</AbsoluteFill>
	);
}

export function PricingScene(): React.ReactElement {
	const copy = useCopy();
	const frame = useCurrentFrame();
	const enter = ramp(frame, [0, 16], [0, 1], easeOut);
	const lift = ramp(frame, [0, 22], [60, 0], easeOut);
	const sub = ramp(frame, [40, 58], [0, 1], easeOut);
	return (
		<AbsoluteFill>
			<LeftColumn top={340} width={820}>
				<Headline size={96} leading={1.08}>
					<div>
						<RevealLine text={copy.pricing[0]} start={6} />
					</div>
					<div>
						<RevealLine text={copy.pricing[1]} start={22} />
					</div>
				</Headline>
				<div
					style={{
						marginTop: 36,
						width: 640,
						fontSize: 32,
						lineHeight: 1.4,
						color: COLORS.muted,
						opacity: sub,
						transform: `translateY(${(1 - sub) * 16}px)`,
					}}
				>
					{copy.pricingSub}
				</div>
			</LeftColumn>
			<div
				style={{
					position: "absolute",
					left: 1100,
					top: 252,
					opacity: enter,
					transform: `translateY(${lift}px)`,
				}}
			>
				<FreeCard
					featureProgress={[
						ramp(frame, [24, 36], [0, 1], easeOut),
						ramp(frame, [32, 44], [0, 1], easeOut),
						ramp(frame, [40, 52], [0, 1], easeOut),
					]}
					ctaProgress={ramp(frame, [56, 70], [0, 1], easeOut)}
				/>
			</div>
		</AbsoluteFill>
	);
}

export function OutroScene(): React.ReactElement {
	const copy = useCopy();
	const frame = useCurrentFrame();
	const lock = ramp(frame, [0, 20], [0, 1], easeOut);
	const button = ramp(frame, [50, 66], [0, 1], easeOut);
	return (
		<AbsoluteFill style={{ ...centered, gap: 56 }}>
			<div style={{ opacity: lock, transform: `scale(${0.9 + 0.1 * lock})` }}>
				<Lockup size={128} />
			</div>
			<Headline size={84} align="center">
				<RevealLine text={copy.outro} start={16} />
			</Headline>
			<div
				style={{
					opacity: button,
					transform: `translateY(${(1 - button) * 20}px)`,
				}}
			>
				<LaunchButton />
			</div>
		</AbsoluteFill>
	);
}
