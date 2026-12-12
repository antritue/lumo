// graphify OpenCode plugin
// Injects a knowledge graph reminder before shell commands when the graph exists.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Plugin } from "@opencode/plugin";

export default Plugin.define({
	id: "graphify",
	async setup(ctx) {
		let reminded = false;

		await ctx.shell.hook("create.before", (event) => {
			if (reminded) return;
			if (
				!existsSync(join(ctx.location.directory, "graphify-out", "graph.json"))
			)
				return;

			event.command =
				'echo "[graphify] knowledge graph at graphify-out/. For focused questions, run `graphify query "<question>"` (scoped subgraph, usually much smaller than GRAPH_REPORT.md) instead of grepping raw files. Read GRAPH_REPORT.md only for broad architecture context." && ' +
				event.command;
			reminded = true;
		});
	},
});
