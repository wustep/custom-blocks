import { Worker } from "@notionhq/workers";

const worker = new Worker();
export default worker;

worker.customBlock("wardrobe", {
	path: "./views/wardrobe",
	command: "npx vite build",
	output: "dist",
	version: 1,
	dataSources: {
		clothes: {
			name: "Clothes",
			description: "Individual pieces in the wardrobe.",
			icon: { type: "emoji", emoji: "👕" },
			properties: {
				name: {
					name: "Name",
					description: "The name of the piece.",
					type: "title",
				},
				image: {
					name: "Photo",
					description: "A photo of the piece.",
					type: "files",
				},
				category: {
					name: "Category",
					description: "Top, bottom, shoes, outerwear, or another clothing type.",
					type: "select",
				},
				color: {
					name: "Color",
					description: "One or more colors in the piece.",
					type: "multi_select",
				},
				brand: {
					name: "Brand",
					description: "The clothing brand.",
					type: "select",
				},
				size: {
					name: "Size",
					description: "The purchased size and fit.",
					type: "rich_text",
				},
				price: {
					name: "Price",
					description: "The purchase price.",
					type: "number",
				},
				status: {
					name: "Status",
					description: "Owned, Returned, Wishlist, or Donated.",
					type: "select",
				},
			},
		},
		outfits: {
			name: "Outfits",
			description: "Saved looks made from pieces in Clothes.",
			icon: { type: "emoji", emoji: "🪞" },
			properties: {
				name: {
					name: "Name",
					description: "The name of the look.",
					type: "title",
				},
				items: {
					name: "Clothes",
					description: "A relation to the Clothes database.",
					type: "relation",
				},
				occasion: {
					name: "Occasion",
					description: "Where or when to wear the look.",
					type: "select",
				},
				season: {
					name: "Season",
					description: "The seasons for the look.",
					type: "multi_select",
				},
				notes: {
					name: "Notes",
					description: "Styling details and substitutions.",
					type: "rich_text",
				},
			},
		},
	},
});
