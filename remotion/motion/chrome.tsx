import { ArrowRight, Check, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { Board } from "./board";
import { useCopy } from "./copy";
import { COLORS, FONT } from "./tokens";

// A display line: weight, tracking and leading live here so scenes only pick a
// size and an alignment. `leading` is left undefined where the copy never wraps.
export function Headline({
	size,
	align,
	tracking = "-0.03em",
	leading,
	children,
}: {
	size: number;
	align?: "left" | "center";
	tracking?: string;
	leading?: number;
	children: ReactNode;
}) {
	return (
		<div
			style={{
				fontSize: size,
				fontWeight: 600,
				letterSpacing: tracking,
				lineHeight: leading,
				textAlign: align,
			}}
		>
			{children}
		</div>
	);
}

// The fixed left column the split scenes share: copy at the left, visual at the right.
export function LeftColumn({
	top,
	width,
	children,
}: {
	top: number;
	width: number;
	children: ReactNode;
}) {
	return (
		<div
			style={{
				position: "absolute",
				left: 140,
				top,
				width,
				fontFamily: FONT,
				color: COLORS.fg,
			}}
		>
			{children}
		</div>
	);
}

export function FreeCard({
	featureProgress,
	ctaProgress,
}: {
	featureProgress: number[];
	ctaProgress: number;
}) {
	const copy = useCopy();
	return (
		<Board width={640} style={{ padding: "52px 56px" }}>
			<div style={{ fontSize: 48, fontWeight: 600, letterSpacing: "-0.02em" }}>
				{copy.free.title}
			</div>
			<div style={{ marginTop: 8, fontSize: 28, color: COLORS.muted }}>
				{copy.free.sub}
			</div>
			<div
				style={{
					marginTop: 36,
					display: "flex",
					flexDirection: "column",
					gap: 22,
				}}
			>
				{copy.free.features.map((text, i) => {
					const p = featureProgress[i] ?? 0;
					return (
						<div
							key={text}
							style={{
								display: "flex",
								alignItems: "center",
								gap: 20,
								fontSize: 30,
								opacity: p,
								transform: `translateX(${(1 - p) * 30}px)`,
							}}
						>
							<span
								style={{
									width: 52,
									height: 52,
									borderRadius: 26,
									background: "rgba(92,163,122,0.12)",
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									flexShrink: 0,
								}}
							>
								<Check size={28} color={COLORS.primary} strokeWidth={2.5} />
							</span>
							{text}
						</div>
					);
				})}
			</div>
			<div
				style={{
					marginTop: 44,
					height: 88,
					borderRadius: 16,
					background: COLORS.primary,
					color: "#FFFFFF",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					fontSize: 32,
					fontWeight: 600,
					opacity: ctaProgress,
					transform: `scale(${0.96 + 0.04 * ctaProgress})`,
				}}
			>
				{copy.free.cta}
			</div>
		</Board>
	);
}

export function Lockup({ size }: { size: number }) {
	return (
		<div style={{ display: "flex", alignItems: "center", gap: size * 0.3 }}>
			<span
				style={{
					width: size,
					height: size,
					borderRadius: size * 0.25,
					background: COLORS.primary,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
				}}
			>
				<Sun size={size * 0.5} color="#FFFFFF" />
			</span>
			<span
				style={{
					fontSize: size * 0.72,
					fontWeight: 600,
					letterSpacing: "-0.02em",
					color: COLORS.fg,
					fontFamily: FONT,
				}}
			>
				Lumo
			</span>
		</div>
	);
}

export function LaunchButton() {
	const copy = useCopy();
	return (
		<div
			style={{
				height: 88,
				padding: "0 56px",
				borderRadius: 16,
				background: COLORS.primary,
				color: "#FFFFFF",
				display: "flex",
				alignItems: "center",
				gap: 16,
				fontSize: 32,
				fontWeight: 600,
				fontFamily: FONT,
			}}
		>
			{copy.launchApp}
			<ArrowRight size={30} />
		</div>
	);
}

// Pointer tip sits at (x + 2, y + 2) in frame coordinates.
export function Cursor({
	x,
	y,
	scale = 1,
}: {
	x: number;
	y: number;
	scale?: number;
}) {
	return (
		<svg
			width={40}
			height={52}
			viewBox="0 0 20 26"
			role="img"
			aria-label="Cursor"
			style={{
				position: "absolute",
				left: x,
				top: y,
				transform: `scale(${scale})`,
				transformOrigin: "0 0",
				filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.25))",
			}}
		>
			<path
				d="M1 1 L1 19 L6 14.5 L9.5 22.5 L12.5 21 L9 13.5 L15.5 13.5 Z"
				fill={COLORS.fg}
				stroke="#FFFFFF"
				strokeWidth={1.5}
				strokeLinejoin="round"
			/>
		</svg>
	);
}
