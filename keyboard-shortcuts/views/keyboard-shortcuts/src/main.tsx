import { NotionCustomBlock } from "@notionhq/custom-blocks/react";
import ReactDOM from "react-dom/client";
import { App, ShortcutLibrary } from "./App";
import "./nds.css";
import "./shortcuts.css";

const root = ReactDOM.createRoot(document.getElementById("root")!);
const params = new URLSearchParams(window.location.search);
const standalonePreview = import.meta.env.DEV && window.self === window.top;

if (standalonePreview) {
	root.render(
		<ShortcutLibrary
			displayMode={params.get("theme") === "dark" ? "dark" : "light"}
			items={[]}
			isLoading={false}
			isBound={false}
		/>,
	);
} else {
	root.render(
		<NotionCustomBlock
			fallback={<div className="block-loading">Loading shortcuts...</div>}
		>
			<App />
		</NotionCustomBlock>,
	);
}
