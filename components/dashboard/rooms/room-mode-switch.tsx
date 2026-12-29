"use client";

import { DoorClosed, Layers2 } from "lucide-react";
import { useTranslations } from "next-intl";

interface RoomModeSwitchProps {
	bulk: boolean;
	disabled?: boolean;
	onBulkChange: (bulk: boolean) => void;
}

export function RoomModeSwitch({
	bulk,
	disabled = false,
	onBulkChange,
}: RoomModeSwitchProps) {
	const t = useTranslations("app.rooms");

	return (
		<button
			type="button"
			role="switch"
			aria-checked={bulk}
			aria-label={t("bulkToggle")}
			disabled={disabled}
			onClick={() => onBulkChange(!bulk)}
			className="relative grid w-full cursor-pointer grid-cols-2 rounded-xl border border-border/70 bg-secondary p-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"
		>
			<span
				aria-hidden="true"
				className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-card shadow-soft transition-transform duration-200 ease-out motion-reduce:transition-none ${
					bulk ? "translate-x-full" : "translate-x-0"
				}`}
			/>
			<span
				className={`relative z-10 flex h-9 items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-200 ${
					bulk ? "text-muted-foreground" : "text-foreground"
				}`}
			>
				<DoorClosed
					className={`h-4 w-4 transition-colors duration-200 ${
						bulk ? "text-muted-foreground" : "text-primary"
					}`}
					aria-hidden="true"
				/>
				{t("singleMode")}
			</span>
			<span
				className={`relative z-10 flex h-9 items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-200 ${
					bulk ? "text-foreground" : "text-muted-foreground"
				}`}
			>
				<Layers2
					className={`h-4 w-4 transition-colors duration-200 ${
						bulk ? "text-primary" : "text-muted-foreground"
					}`}
					aria-hidden="true"
				/>
				{t("bulkMode")}
			</span>
		</button>
	);
}
