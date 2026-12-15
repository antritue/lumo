import { CircleCheck, CircleDashed, Clock, DoorOpen } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { formatCurrency } from "@/lib/utils";
import { useCopy } from "./copy";
import { COLORS, FONT } from "./tokens";

// Mirrors the dashboard's overview card (components/dashboard/overview),
// drawn at 2x so it reads at 1080p. Sizes are in px of the 1920x1080 frame.

const BORDER = 2;
const PAD = 32;
const SUMMARY_H = 224;
const HEADER_H = 96;
const ROW_H = 114;
const ICON = 64;
const NAME_COL = 240;
const BADGE_COL = 200;
const GAP = 24;

// Centre of a row's status badge, relative to the board's top-left corner.
// Only the board knows how it lays out its rows, so callers that aim at a
// badge (the cursor in the board scene) ask for it here.
export const badgeCenter = (rowIndex: number): { x: number; y: number } => ({
	x: BORDER + PAD + ICON + GAP + NAME_COL + GAP + BADGE_COL / 2,
	y: BORDER + SUMMARY_H + HEADER_H + rowIndex * ROW_H + ROW_H / 2 + 1,
});

const BOARD_WIDTH = 1040;

export function Board({
	width,
	style,
	children,
}: {
	width: number;
	style?: CSSProperties;
	children: ReactNode;
}) {
	return (
		<div
			style={{
				width,
				boxSizing: "border-box",
				background: COLORS.card,
				border: `${BORDER}px solid ${COLORS.border}`,
				borderRadius: 24,
				boxShadow:
					"0 16px 40px -16px rgba(28,32,30,0.18), 0 4px 12px -4px rgba(28,32,30,0.08)",
				overflow: "hidden",
				fontFamily: FONT,
				color: COLORS.fg,
				...style,
			}}
		>
			{children}
		</div>
	);
}

function Pill({
	label,
	color,
	border,
	background,
}: {
	label: string;
	color: string;
	border: string;
	background: string;
}) {
	return (
		<span
			style={{
				display: "inline-flex",
				alignItems: "center",
				borderRadius: 12,
				border: `2px solid ${border}`,
				background,
				padding: "4px 16px",
				fontSize: 24,
				fontWeight: 500,
				color,
				whiteSpace: "nowrap",
				lineHeight: 1.4,
			}}
		>
			{label}
		</span>
	);
}

function StatusBadge({ status }: { status: OverviewRow["status"] }) {
	const copy = useCopy();
	if (status === "none") {
		return (
			<Pill
				label={copy.statusNotRecorded}
				color={COLORS.muted}
				border={COLORS.border}
				background="transparent"
			/>
		);
	}
	const paid = status === "paid";
	return (
		<Pill
			label={paid ? copy.statusPaid : copy.statusPending}
			color={paid ? COLORS.paid : COLORS.pending}
			border={paid ? "rgba(34,197,94,0.4)" : "rgba(245,158,11,0.4)"}
			background="transparent"
		/>
	);
}

export interface OverviewRow {
	name: string;
	amount: number;
	status: "paid" | "pending" | "none";
	badgeScale?: number;
}

function countStatuses(rows: OverviewRow[]) {
	const total = rows.length;
	const paid = rows.filter((row) => row.status === "paid").length;
	const notRecorded = rows.filter((row) => row.status === "none").length;
	return { total, paid, notRecorded, pending: total - paid - notRecorded };
}

function SummaryCards({
	collected,
	pendingAmount,
	pendingCount,
	paid,
	total,
	notRecorded,
}: {
	collected: number;
	pendingAmount: number;
	pendingCount: number;
	paid: number;
	total: number;
	notRecorded: number;
}) {
	const copy = useCopy();
	const items = [
		{
			key: "collected",
			icon: CircleCheck,
			iconBg: "rgba(34,197,94,0.1)",
			iconColor: COLORS.paidIcon,
			label: copy.summary.collected,
			value: formatCurrency(collected),
			valueColor: COLORS.paidText,
			hint: copy.summary.collectedHint(paid, total),
		},
		{
			key: "pending",
			icon: Clock,
			iconBg: "rgba(245,158,11,0.1)",
			iconColor: COLORS.pendingIcon,
			label: copy.summary.pending,
			value: formatCurrency(pendingAmount),
			valueColor: COLORS.pendingText,
			hint: copy.summary.pendingHint(pendingCount),
		},
		{
			key: "not-recorded",
			icon: CircleDashed,
			iconBg: COLORS.secondary,
			iconColor: COLORS.muted,
			label: copy.summary.notRecorded,
			value: copy.roomsCount(notRecorded),
			valueColor: COLORS.fg,
			hint: copy.summary.notRecordedHint,
		},
	];
	return (
		<div
			style={{
				display: "grid",
				gridTemplateColumns: "1fr 1fr 1fr",
				height: SUMMARY_H,
				boxSizing: "border-box",
				borderBottom: `${BORDER}px solid ${COLORS.border}`,
			}}
		>
			{items.map((item, i) => (
				<div
					key={item.key}
					style={{
						boxSizing: "border-box",
						padding: "28px 32px",
						borderLeft:
							i === 0 ? undefined : `${BORDER}px solid ${COLORS.border}`,
						display: "flex",
						flexDirection: "column",
						gap: 8,
					}}
				>
					<div style={{ display: "flex", alignItems: "center", gap: 16 }}>
						<span
							style={{
								width: 48,
								height: 48,
								borderRadius: 14,
								background: item.iconBg,
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								flexShrink: 0,
							}}
						>
							<item.icon size={26} color={item.iconColor} />
						</span>
						<span
							style={{
								fontSize: 26,
								fontWeight: 500,
								color: "rgba(29,32,30,0.8)",
							}}
						>
							{item.label}
						</span>
					</div>
					<div
						style={{
							fontSize: 40,
							fontWeight: 600,
							letterSpacing: "-0.02em",
							color: item.valueColor,
							fontVariantNumeric: "tabular-nums",
							marginTop: 6,
						}}
					>
						{item.value}
					</div>
					<div style={{ fontSize: 24, color: COLORS.muted }}>{item.hint}</div>
				</div>
			))}
		</div>
	);
}

export function OverviewBoard({
	rows,
	collected,
	pending,
}: {
	rows: OverviewRow[];
	collected: number;
	pending: number;
}) {
	const copy = useCopy();
	const counts = countStatuses(rows);
	return (
		<Board width={BOARD_WIDTH}>
			<SummaryCards
				collected={collected}
				pendingAmount={pending}
				pendingCount={counts.pending}
				paid={counts.paid}
				total={counts.total}
				notRecorded={counts.notRecorded}
			/>
			<div
				style={{
					height: HEADER_H,
					boxSizing: "border-box",
					padding: `0 ${PAD}px`,
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
				}}
			>
				<span style={{ fontSize: 30, fontWeight: 600 }}>{copy.property}</span>
				<span style={{ fontSize: 24, color: COLORS.muted }}>
					{copy.roomsCount(rows.length)}
				</span>
			</div>
			{rows.map((row) => (
				<div
					key={row.name}
					style={{
						display: "grid",
						gridTemplateColumns: `${ICON}px ${NAME_COL}px ${BADGE_COL}px 1fr`,
						columnGap: GAP,
						alignItems: "center",
						height: ROW_H,
						boxSizing: "border-box",
						padding: `0 ${PAD}px`,
						borderTop: `${BORDER}px solid ${COLORS.border}`,
					}}
				>
					<span
						style={{
							width: ICON,
							height: ICON,
							borderRadius: 16,
							background: "rgba(244,245,244,0.6)",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
						}}
					>
						<DoorOpen size={30} color={COLORS.muted} />
					</span>
					<span style={{ fontSize: 30, fontWeight: 500 }}>{row.name}</span>
					<span
						style={{
							display: "flex",
							justifyContent: "center",
							transform: `scale(${row.badgeScale ?? 1})`,
						}}
					>
						<StatusBadge status={row.status} />
					</span>
					<span
						style={{
							textAlign: "right",
							fontSize: 30,
							fontWeight: 600,
							fontVariantNumeric: "tabular-nums",
						}}
					>
						{formatCurrency(row.amount)}
					</span>
				</div>
			))}
		</Board>
	);
}

export interface MonthTile {
	month: string;
	status: "paid" | "pending" | "none";
	// 0 to 1: how far the tile has filled in.
	fill: number;
}

export function MonthBoard({
	roomName,
	tiles,
}: {
	roomName: string;
	tiles: MonthTile[];
}) {
	const copy = useCopy();
	const paidCount = tiles.filter((tile) => tile.status === "paid").length;
	return (
		<Board width={760}>
			<div
				style={{
					height: 112,
					boxSizing: "border-box",
					padding: `0 ${PAD}px`,
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
				}}
			>
				<span style={{ fontSize: 34, fontWeight: 600 }}>{roomName}</span>
				<span
					style={{
						fontSize: 28,
						color: COLORS.muted,
						fontVariantNumeric: "tabular-nums",
					}}
				>
					{copy.monthsPaid(paidCount)}
				</span>
			</div>
			<div
				style={{
					display: "grid",
					gridTemplateColumns: "repeat(4, 1fr)",
					gap: 16,
					padding: `0 ${PAD}px ${PAD}px`,
				}}
			>
				{tiles.map((tile) => {
					const paid = tile.status === "paid";
					const tone = paid ? COLORS.paid : COLORS.pending;
					const showTone = tile.status !== "none";
					const label =
						tile.status === "none"
							? copy.statusNotRecorded
							: paid
								? copy.statusPaid
								: copy.statusPending;
					const labelColor =
						tile.status === "none"
							? COLORS.muted
							: paid
								? COLORS.paidText
								: COLORS.pendingText;
					return (
						<div
							key={tile.month}
							style={{
								position: "relative",
								height: 112,
								boxSizing: "border-box",
								borderRadius: 16,
								border: `${BORDER}px solid ${COLORS.border}`,
								padding: "14px 16px",
								display: "flex",
								flexDirection: "column",
								justifyContent: "space-between",
							}}
						>
							{showTone && (
								<div
									style={{
										position: "absolute",
										inset: -BORDER,
										borderRadius: 16,
										background: `${tone}1A`,
										border: `${BORDER}px solid ${tone}66`,
										opacity: tile.fill,
									}}
								/>
							)}
							<span
								style={{
									position: "relative",
									fontSize: 28,
									fontWeight: 600,
									color: COLORS.fg,
								}}
							>
								{tile.month}
							</span>
							<span
								style={{
									position: "relative",
									fontSize: 20,
									fontWeight: 500,
									color: labelColor,
									opacity: tile.status === "none" ? 1 : tile.fill,
								}}
							>
								{label}
							</span>
						</div>
					);
				})}
			</div>
		</Board>
	);
}
