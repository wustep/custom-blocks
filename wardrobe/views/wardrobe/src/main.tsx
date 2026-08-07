import {
	NotionCustomBlock,
	NotionTokenScope,
} from "@notionhq/custom-blocks/react";
import ReactDOM from "react-dom/client";
import { App, WardrobeStudio } from "./App";
import "./wardrobe.css";

const root = ReactDOM.createRoot(document.getElementById("root")!);
const standalonePreview = import.meta.env.DEV && window.self === window.top;
const params = new URLSearchParams(window.location.search);

if (standalonePreview) {
	root.render(
		<WardrobeStudio
			displayMode={params.get("theme") === "dark" ? "dark" : "light"}
			clothingRows={[]}
			outfitRows={[]}
			clothesBound={false}
			outfitsBound={false}
			outfitPropertyIds={{}}
			isLoading={false}
			demo
		/>,
	);
} else {
	root.render(
		<NotionCustomBlock fallback={<div className="block-loading">Opening wardrobe...</div>}>
			<NotionTokenScope>
				<App />
			</NotionTokenScope>
		</NotionCustomBlock>,
	);
}
