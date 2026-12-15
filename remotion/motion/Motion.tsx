import { AbsoluteFill, Html5Audio, Sequence, staticFile } from "remotion";
import { COPY, CopyContext, type MotionLocale } from "./copy";
import { Ambient, Wipe } from "./helpers";
import {
	BoardScene,
	HistoryScene,
	HookScene,
	OutroScene,
	PricingScene,
	ProblemScene,
} from "./scenes";
import { CLICK_FRAME, SCENES } from "./timeline";
import { COLORS } from "./tokens";

export function Motion({
	locale = "en",
}: {
	locale?: MotionLocale;
}): React.ReactElement {
	return (
		<CopyContext.Provider value={COPY[locale]}>
			<AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: "hidden" }}>
				<Ambient />
				<Sequence
					from={SCENES.hook.from}
					durationInFrames={SCENES.hook.to - SCENES.hook.from}
				>
					<HookScene />
				</Sequence>
				<Sequence
					from={SCENES.problem.from}
					durationInFrames={SCENES.problem.to - SCENES.problem.from}
				>
					<ProblemScene />
				</Sequence>
				<Sequence
					from={SCENES.board.from}
					durationInFrames={SCENES.board.to - SCENES.board.from}
				>
					<BoardScene />
				</Sequence>
				<Sequence
					from={SCENES.history.from}
					durationInFrames={SCENES.history.to - SCENES.history.from}
				>
					<HistoryScene />
				</Sequence>
				<Sequence
					from={SCENES.pricing.from}
					durationInFrames={SCENES.pricing.to - SCENES.pricing.from}
				>
					<PricingScene />
				</Sequence>
				<Sequence
					from={SCENES.outro.from}
					durationInFrames={SCENES.outro.to - SCENES.outro.from}
				>
					<OutroScene />
				</Sequence>
				<Wipe at={SCENES.problem.from} />
				<Wipe at={SCENES.history.from} />
				<Wipe at={SCENES.outro.from} />
				<Html5Audio src={staticFile("audio/music.mp3")} volume={0.85} />
				<Sequence from={CLICK_FRAME}>
					<Html5Audio src={staticFile("audio/click.ogg")} volume={0.5} />
				</Sequence>
			</AbsoluteFill>
		</CopyContext.Provider>
	);
}
