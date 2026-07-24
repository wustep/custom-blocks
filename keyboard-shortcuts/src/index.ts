import { Worker } from "@notionhq/workers";

const worker = new Worker();
export default worker;

worker.customBlock("keyboardShortcuts", {
	path: "./views/keyboard-shortcuts",
	command: "npx vite build",
	output: "dist",
	version: 1,
	dataSources: {
		shortcuts: {
			name: "Keyboard shortcuts",
			description: "Commands, key combinations, and the context they apply to.",
			icon: { type: "emoji", emoji: "⌨️" },
			properties: {
				action: {
					name: "Name",
					description: "What the shortcut does.",
					type: "title",
				},
				shortcut: {
					name: "Shortcut",
					description: "The key combination, such as ⌘ + Shift + P.",
					type: "rich_text",
				},
				category: {
					name: "Tag",
					description: "The kind of task this shortcut performs.",
					type: "select",
				},
				platform: {
					name: "Platform",
					description: "The app or operating system for this shortcut.",
					type: "select",
				},
				favorite: {
					name: "Starred",
					description: "Pin frequently used shortcuts.",
					type: "checkbox",
				},
				archived: {
					name: "Archived",
					description: "Hide old or duplicate shortcuts.",
					type: "checkbox",
				},
				custom: {
					name: "Custom",
					description: "Marks shortcuts configured by the user.",
					type: "checkbox",
				},
				url: {
					name: "URL",
					description: "Optional source or reference link.",
					type: "url",
				},
			},
		},
	},
});
