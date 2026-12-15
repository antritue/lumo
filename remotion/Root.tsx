import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { Composition } from "remotion";
import { Motion } from "./motion/Motion";
import { SCENES } from "./motion/timeline";
import { FPS, HEIGHT, WIDTH } from "./motion/tokens";

loadInter("normal", {
	weights: ["400", "500", "600", "700", "800"],
	subsets: ["latin", "vietnamese"],
});

export function RemotionRoot(): React.ReactElement {
	return (
		<>
			<Composition
				id="Motion"
				component={Motion}
				durationInFrames={SCENES.outro.to}
				fps={FPS}
				width={WIDTH}
				height={HEIGHT}
			/>
			<Composition
				id="MotionVi"
				component={Motion}
				defaultProps={{ locale: "vi" }}
				durationInFrames={SCENES.outro.to}
				fps={FPS}
				width={WIDTH}
				height={HEIGHT}
			/>
		</>
	);
}
