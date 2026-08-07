import { pages } from "@notionhq/custom-blocks";
import type {
	NotionDataSourceId,
	NotionDataSourcePage,
	NotionRecordPointer,
} from "@notionhq/custom-blocks";
import { useDataSource, useTheme } from "@notionhq/custom-blocks/react";
import {
	useDeferredValue,
	useEffect,
	useMemo,
	useState,
} from "react";

type DisplayMode = "light" | "dark";

type Clothing = {
	id: string;
	name: string;
	image?: string;
	category: string;
	color: string;
	brand: string;
	size: string;
	price?: number;
	status: string;
};

type Outfit = {
	id: string;
	name: string;
	itemIds: string[];
	occasion: string;
	seasons: string[];
	notes: string;
};

const DEMO_CLOTHES: Clothing[] = [
	{ id: "linen-shirt", name: "AIRism Cotton T-Shirt", category: "Top", color: "Navy", brand: "Uniqlo", size: "S", status: "Owned" },
	{ id: "cream-trouser", name: "The Chino 2.0 — Black", category: "Pants", color: "Black", brand: "Bonobos", size: "29 x 30, Slim", price: 79.2, status: "Owned" },
	{ id: "field-jacket", name: "Windproof Stand Blouson", category: "Outerwear", color: "Olive", brand: "Uniqlo", size: "S", status: "Owned" },
	{ id: "black-tee", name: "Forever Soft Cotton Pocket Tee", category: "Top", color: "White", brand: "Bonobos", size: "S", price: 19, status: "Owned" },
	{ id: "washed-denim", name: "Wide Chino Pants", category: "Pants", color: "Gray", brand: "Uniqlo", size: "", status: "Owned" },
	{ id: "loafers", name: "Leather derby shoes", category: "Shoes", color: "Burgundy", brand: "Other", size: "9", status: "Owned" },
	{ id: "wool-coat", name: "Mackinaw wool cruiser", category: "Outerwear", color: "Charcoal", brand: "Filson", size: "S", status: "Owned" },
	{ id: "silver-watch", name: "Original briefcase", category: "Accessory", color: "Tan", brand: "Filson", size: "", status: "Owned" },
];

const DEMO_OUTFITS: Outfit[] = [
	{ id: "everyday-casual", name: "Everyday casual", itemIds: ["black-tee", "cream-trouser", "field-jacket"], occasion: "Casual", seasons: ["Spring", "Summer", "Fall"], notes: "White pocket tee, black chinos, and a light blouson." },
	{ id: "sf-commute", name: "Windy SF commute", itemIds: ["linen-shirt", "washed-denim", "field-jacket", "silver-watch"], occasion: "Work", seasons: ["Spring", "Fall", "Winter"], notes: "A Karl-the-fog-proof commute layer." },
];

function text(value: unknown, fallback = ""): string {
	if (typeof value === "string") return value.trim() || fallback;
	if (typeof value === "number") return String(value);
	return fallback;
}

function list(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value.filter((item): item is string => typeof item === "string");
}

function relationIds(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((item) => {
			const pointer = item as NotionRecordPointer;
			return pointer && typeof pointer === "object" && typeof pointer.id === "string"
				? pointer.id
				: null;
		})
		.filter((id): id is string => id !== null);
}

function firstImage(value: unknown): string | undefined {
	if (typeof value === "string" && value.startsWith("http")) return value;
	return list(value).find((item) => item.startsWith("http"));
}

function parseClothing(row: NotionDataSourcePage): Clothing {
	const properties = row.propertiesByKey;
	return {
		id: row.id,
		name: text(properties.name, "Untitled piece"),
		image: firstImage(properties.image),
		category: text(properties.category, "Other"),
		color: list(properties.color).join(", ") || "Neutral",
		brand: text(properties.brand, "Other"),
		size: text(properties.size),
		price:
			typeof properties.price === "number" ? properties.price : undefined,
		status: text(properties.status, "Owned"),
	};
}

function parseOutfit(row: NotionDataSourcePage): Outfit {
	const properties = row.propertiesByKey;
	return {
		id: row.id,
		name: text(properties.name, "Untitled look"),
		itemIds: relationIds(properties.items),
		occasion: text(properties.occasion, "Any occasion"),
		seasons: list(properties.season),
		notes: text(properties.notes),
	};
}

function SearchIcon() {
	return (
		<svg viewBox="0 0 20 20" aria-hidden="true">
			<circle cx="8.5" cy="8.5" r="5.25" />
			<path d="m12.5 12.5 4 4" />
		</svg>
	);
}

function GarmentMark({ category }: { category: string }) {
	const value = category.toLocaleLowerCase();
	let mark: React.ReactNode;

	if (value.includes("shoe") || value.includes("boot") || value.includes("sneaker")) {
		mark = (
			<>
				<path d="M8 48c9 0 15-9 20-20h10c2 10 7 15 18 19v10H8V48Z" />
				<path d="M17 51h35M33 34h9M36 39h10" />
			</>
		);
	} else if (value.includes("short")) {
		mark = (
			<>
				<path d="M16 10h32l2 22-5 28H33l-1-22-1 22H19l-5-28 2-22Z" />
				<path d="M16 18h32M32 18v20M20 25l8 3M44 25l-8 3" />
			</>
		);
	} else if (/pant|trouser|bottom|jean|chino/.test(value)) {
		mark = (
			<>
				<path d="M17 8h30l1 19-6 38H34l-2-34-2 34h-9l-6-38 2-19Z" />
				<path d="M17 17h30M32 17v14M22 23l6 3M42 23l-6 3" />
			</>
		);
	} else if (value.includes("skirt")) {
		mark = (
			<>
				<path d="M23 9h18l2 12 10 43H11l10-43 2-12Z" />
				<path d="M21 21h22M23 27 18 58M32 27v31M41 27l5 31" />
			</>
		);
	} else if (value.includes("dress")) {
		mark = (
			<>
				<path d="m25 7 7 5 7-5 5 13-7 10 15 34H12l15-34-7-10 5-13Z" />
				<path d="M27 30h10M20 53h24" />
			</>
		);
	} else if (/outer|coat|jacket|blazer/.test(value)) {
		mark = (
			<>
				<path d="m20 9 12-4 12 4 12 15-9 8-3-7v40H20V25l-3 7-9-8L20 9Z" />
				<path d="m26 8 6 13 6-13M32 21v44M25 39h4M35 39h4" />
			</>
		);
	} else if (/access|bag|purse/.test(value)) {
		mark = (
			<>
				<path d="M13 25h38l4 37H9l4-37Z" />
				<path d="M22 26v-7c0-7 4-11 10-11s10 4 10 11v7M17 36h30" />
			</>
		);
	} else if (value.includes("hat") || value.includes("cap")) {
		mark = (
			<>
				<path d="M17 39c0-17 6-28 15-28s15 11 15 28H17Z" />
				<path d="M8 40h39c7 0 9 6 9 10H8V40Z" />
			</>
		);
	} else {
		mark = (
			<>
				<path d="m19 11 13-5 13 5 11 13-9 8-4-6v38H21V26l-4 6-9-8 11-13Z" />
				<path d="M25 9c0 5 2 8 7 8s7-3 7-8M21 43h22" />
			</>
		);
	}

	return (
		<svg viewBox="0 0 64 72" aria-hidden="true">{mark}</svg>
	);
}

function colorToken(color: string): string {
	const value = color.toLocaleLowerCase();
	if (/black|charcoal|gray|grey/.test(value)) return "graphite";
	if (/navy|blue|denim/.test(value)) return "blue";
	if (/cream|white|ivory|beige/.test(value)) return "cream";
	if (/green|olive|moss/.test(value)) return "moss";
	if (/red|burgundy|wine|oxblood/.test(value)) return "wine";
	if (/brown|tan|camel/.test(value)) return "camel";
	return "silver";
}

function ClothingCard({
	item,
	selected,
	onSelect,
}: {
	item: Clothing;
	selected: boolean;
	onSelect: () => void;
}) {
	const details = [
		item.brand,
		item.category,
		item.color !== "Neutral" ? item.color : "",
	]
		.filter(Boolean)
		.join(" · ");
	const purchase = [
		item.size ? `Size ${item.size}` : "",
		item.price !== undefined ? `$${item.price.toFixed(2)}` : "",
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<article className={`clothing-card${selected ? " is-selected" : ""}`}>
			<button
				type="button"
				className="piece-select"
				onClick={onSelect}
				aria-pressed={selected}
				aria-label={`${selected ? "Remove" : "Add"} ${item.name} ${selected ? "from" : "to"} look`}
			>
				<span className="hanger-hook" aria-hidden="true" />
				<span className={`piece-visual tone-${colorToken(item.color)}`}>
					{item.image ? (
						<img src={item.image} alt="" draggable={false} />
					) : (
						<GarmentMark category={item.category} />
					)}
					<span className="selected-check" aria-hidden="true">✓</span>
				</span>
			</button>
			<div className="piece-copy">
				<div>
					<h3>{item.name}</h3>
					<p>{details}</p>
					{purchase ? <p className="purchase-meta">{purchase}</p> : null}
				</div>
			</div>
		</article>
	);
}

function OutfitCard({
	outfit,
	items,
}: {
	outfit: Outfit;
	items: Clothing[];
}) {
	return (
		<article className="outfit-card">
			<div className="outfit-picture">
				<div className="outfit-stack" aria-hidden="true">
					{items.slice(0, 4).map((item, index) => (
						<span
							key={item.id}
							className={`tone-${colorToken(item.color)}`}
							style={{ "--stack-index": index } as React.CSSProperties}
						>
							<GarmentMark category={item.category} />
						</span>
					))}
					{items.length === 0 ? <span className="empty-look">No pieces linked</span> : null}
				</div>
			</div>
			<div className="outfit-copy">
				<p>
					{[outfit.occasion, ...outfit.seasons].filter(Boolean).join(" · ")}
				</p>
				<h3>{outfit.name}</h3>
				{outfit.notes ? <div className="outfit-notes">{outfit.notes}</div> : null}
				<div className="piece-dots" aria-label={`${items.length} linked pieces`}>
					{items.slice(0, 6).map((item) => (
						<span key={item.id} className={`tone-${colorToken(item.color)}`} title={item.name} />
					))}
					<small>{items.length} {items.length === 1 ? "piece" : "pieces"}</small>
				</div>
			</div>
		</article>
	);
}

export function App() {
	const theme = useTheme();
	const clothes = useDataSource("clothes", { limit: 999 });
	const outfits = useDataSource("outfits", { limit: 999 });
	const outfitPropertyId = (
		key: string,
		name: string,
		type: string,
	): string | undefined =>
		outfits.propertyIdsByKey[key] ??
		Object.entries(outfits.propertySchemasById).find(
			([, schema]) => schema.name === name && schema.type === type,
		)?.[0];

	return (
		<WardrobeStudio
			displayMode={theme === "dark" ? "dark" : "light"}
			clothingRows={clothes.items}
			outfitRows={outfits.items}
			clothesBound={Boolean(clothes.propertySchemasByKey.name)}
			outfitsBound={Boolean(
				outfitPropertyId("name", "Name", "title") &&
				outfitPropertyId("items", "Clothes", "relation"),
			)}
			outfitsDataSourceId={outfits.collectionSchema?.id}
			outfitPropertyIds={{
				name: outfitPropertyId("name", "Name", "title"),
				items: outfitPropertyId("items", "Clothes", "relation"),
				occasion: outfitPropertyId("occasion", "Occasion", "select"),
				season: outfitPropertyId("season", "Season", "multi_select"),
			}}
			isLoading={
				(clothes.isLoading && clothes.items.length === 0) ||
				(outfits.isLoading && outfits.items.length === 0)
			}
			errorMessage={clothes.error?.message ?? outfits.error?.message}
		/>
	);
}

export function WardrobeStudio({
	displayMode,
	clothingRows,
	outfitRows,
	clothesBound,
	outfitsBound,
	outfitsDataSourceId,
	outfitPropertyIds,
	isLoading,
	errorMessage,
	demo = false,
}: {
	displayMode: DisplayMode;
	clothingRows: NotionDataSourcePage[];
	outfitRows: NotionDataSourcePage[];
	clothesBound: boolean;
	outfitsBound: boolean;
	outfitsDataSourceId?: NotionDataSourceId;
	outfitPropertyIds: {
		name?: string;
		items?: string;
		occasion?: string;
		season?: string;
	};
	isLoading: boolean;
	errorMessage?: string;
	demo?: boolean;
}) {
	const [query, setQuery] = useState("");
	const deferredQuery = useDeferredValue(query);
	const [category, setCategory] = useState("All");
	const [composerOpen, setComposerOpen] = useState(false);
	const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
	const [lookName, setLookName] = useState("");
	const [occasion, setOccasion] = useState("");
	const [season, setSeason] = useState("");
	const [writeError, setWriteError] = useState<string | null>(null);
	const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

	const allClothes = useMemo(
		() => (demo ? DEMO_CLOTHES : clothingRows.map(parseClothing)),
		[clothingRows, demo],
	);
	const clothes = useMemo(
		() =>
			allClothes.filter(
				(item) => item.status.toLocaleLowerCase() !== "returned",
			),
		[allClothes],
	);
	const outfits = useMemo(
		() => (demo ? DEMO_OUTFITS : outfitRows.map(parseOutfit)),
		[demo, outfitRows],
	);
	const clothesById = useMemo(
		() => new Map(clothes.map((item) => [item.id, item])),
		[clothes],
	);
	const categories = useMemo(() => {
		const counts = new Map<string, number>();
		for (const item of clothes) {
			counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
		}
		return [
			{ name: "All", count: clothes.length },
			...[...counts.entries()]
				.sort((a, b) => a[0].localeCompare(b[0]))
				.map(([name, count]) => ({ name, count })),
		];
	}, [clothes]);
	const visibleClothes = useMemo(() => {
		const needle = deferredQuery.trim().toLocaleLowerCase();
		return clothes.filter((item) => {
			if (category !== "All" && item.category !== category) return false;
			if (!needle) return true;
			return [
				item.name,
				item.brand,
				item.category,
				item.color,
				item.size,
				item.status,
			]
				.join(" ")
				.toLocaleLowerCase()
				.includes(needle);
		});
	}, [category, clothes, deferredQuery]);
	const sortedOutfits = useMemo(
		() => [...outfits].sort((a, b) => a.name.localeCompare(b.name)),
		[outfits],
	);
	const selectedClothes = useMemo(
		() => [...selectedIds].map((id) => clothesById.get(id)).filter((item): item is Clothing => Boolean(item)),
		[clothesById, selectedIds],
	);

	useEffect(() => {
		if (category !== "All" && !categories.some((item) => item.name === category)) {
			setCategory("All");
		}
	}, [categories, category]);

	function toggleSelected(id: string) {
		setSelectedIds((current) => {
			const next = new Set(current);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}

	async function saveLook() {
		const name = lookName.trim();
		if (!name || selectedIds.size === 0 || saveState === "saving") return;
		if (!outfitPropertyIds.name || !outfitPropertyIds.items) {
			setWriteError("Connect the Outfits Name and Clothes properties before saving.");
			return;
		}
		setWriteError(null);
		setSaveState("saving");
		if (demo) {
			window.setTimeout(() => {
				setSaveState("saved");
				setLookName("");
				setOccasion("");
				setSeason("");
				setSelectedIds(new Set());
				window.setTimeout(() => setSaveState("idle"), 1600);
			}, 450);
			return;
		}
		const properties: Parameters<typeof pages.create>[0]["properties"] = {
			[outfitPropertyIds.name]: {
				type: "title",
				title: [{ type: "text", text: { content: name } }],
			},
			[outfitPropertyIds.items]: {
				type: "relation",
				relation: [...selectedIds].map((id) => ({ id })),
			},
		};
		if (occasion.trim() && outfitPropertyIds.occasion) {
			properties[outfitPropertyIds.occasion] = {
				type: "select",
				select: { name: occasion.trim() },
			};
		}
		if (season && outfitPropertyIds.season) {
			properties[outfitPropertyIds.season] = {
				type: "multi_select",
				multi_select: [{ name: season }],
			};
		}
		try {
			const result = await pages.create({
				parent: outfitsDataSourceId
					? { type: "data_source_id", data_source_id: outfitsDataSourceId }
					: { type: "data_source_key", key: "outfits" },
				properties,
			});
			if (result.status === "success") {
				setSaveState("saved");
				setLookName("");
				setOccasion("");
				setSeason("");
				setSelectedIds(new Set());
				window.setTimeout(() => setSaveState("idle"), 1600);
				return;
			}
			setWriteError(`The look wasn't saved: ${result.error.message}`);
		} catch (error) {
			setWriteError(
				error instanceof Error
					? `The look wasn't saved: ${error.message}`
					: "The look wasn't saved. Please try again.",
			);
		}
		setSaveState("idle");
	}

	const connected = clothesBound && outfitsBound;

	return (
		<main className="wardrobe-studio" data-display-mode={displayMode}>
			<header className="studio-header">
				<div className="wordmark">
					<span className="wordmark-rule" aria-hidden="true" />
					<div>
						<p>Personal archive</p>
						<h1>Wardrobe</h1>
					</div>
				</div>
				<div className="header-meta" aria-label="Wardrobe totals">
					<span><strong>{clothes.length}</strong> pieces</span>
					<span><strong>{outfits.length}</strong> looks</span>
					{allClothes.length > clothes.length ? (
						<span>{allClothes.length - clothes.length} returned hidden</span>
					) : null}
					<button
						type="button"
						className={composerOpen ? "is-active" : ""}
						onClick={() => setComposerOpen((open) => !open)}
						aria-expanded={composerOpen}
					>
						{composerOpen ? "Close builder" : "Build a look"}
					</button>
				</div>
			</header>

			{isLoading ? <div className="status-card">Opening your wardrobe...</div> : null}
			{errorMessage ? <div className="status-card is-error" role="alert">{errorMessage}</div> : null}
			{!isLoading && !errorMessage && !connected && !demo ? (
				<div className="status-card">
					<strong>Connect both databases.</strong>
					<span>Map Clothes and Outfits, then match the named properties. Only Name and the Clothes relation are required.</span>
				</div>
			) : null}
			{writeError ? (
				<button type="button" className="write-error" onClick={() => setWriteError(null)}>
					{writeError} <span>Dismiss</span>
				</button>
			) : null}

			<div className="studio-grid">
				<section className="closet-panel" aria-labelledby="closet-title">
					<div className="section-heading">
						<div>
							<p>Clothes</p>
							<h2 id="closet-title">The closet rail</h2>
						</div>
						<span>{visibleClothes.length} showing</span>
					</div>
					<div className="filters">
						<label className="search-field">
							<SearchIcon />
							<span className="visually-hidden">Search clothes</span>
							<input
								type="search"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="Find a piece..."
								autoComplete="off"
							/>
						</label>
					</div>
					<nav className="category-rail" aria-label="Clothing categories">
						{categories.map((item) => (
							<button
								type="button"
								key={item.name}
								className={category === item.name ? "is-active" : ""}
								onClick={() => setCategory(item.name)}
								aria-pressed={category === item.name}
							>
								{item.name}<span>{item.count}</span>
							</button>
						))}
					</nav>
					<div className="clothing-grid">
						{visibleClothes.map((item) => (
							<ClothingCard
								key={item.id}
								item={item}
								selected={selectedIds.has(item.id)}
								onSelect={() => {
									toggleSelected(item.id);
									if (!composerOpen) setComposerOpen(true);
								}}
							/>
						))}
					</div>
					{visibleClothes.length === 0 ? (
						<div className="empty-state">No pieces match these filters.</div>
					) : null}
				</section>

				<aside className="lookbook-panel" aria-labelledby="lookbook-title">
					<div className="section-heading">
						<div>
							<p>Outfits</p>
							<h2 id="lookbook-title">Saved looks</h2>
						</div>
					</div>
					<div className="outfit-list">
						{sortedOutfits.map((outfit) => (
							<OutfitCard
								key={outfit.id}
								outfit={outfit}
								items={outfit.itemIds.map((id) => clothesById.get(id)).filter((item): item is Clothing => Boolean(item))}
							/>
						))}
					</div>
					{sortedOutfits.length === 0 ? (
						<div className="empty-state">Your saved looks will appear here.</div>
					) : null}
				</aside>
			</div>

			{composerOpen ? (
				<section className="look-composer" aria-label="Build an outfit">
					<div className="composer-copy">
						<p>New outfit</p>
						<h2>{selectedIds.size ? `${selectedIds.size} ${selectedIds.size === 1 ? "piece" : "pieces"} on the rail` : "Choose pieces above"}</h2>
					</div>
					<div className="selected-strip">
						{selectedClothes.map((item) => (
							<button type="button" key={item.id} onClick={() => toggleSelected(item.id)} aria-label={`Remove ${item.name}`}>
								<span className={`tone-${colorToken(item.color)}`}><GarmentMark category={item.category} /></span>
								<small>{item.name}</small>
							</button>
						))}
					</div>
					<form
						className="composer-form"
						onSubmit={(event) => {
							event.preventDefault();
							void saveLook();
						}}
					>
						<label>
							<span>Look name</span>
							<input
								value={lookName}
								onChange={(event) => setLookName(event.target.value)}
								placeholder="e.g. Gallery opening"
								autoComplete="off"
								spellCheck={false}
							/>
						</label>
						<label>
							<span>Occasion</span>
							<select value={occasion} onChange={(event) => setOccasion(event.target.value)}>
								<option value="">Optional</option>
								<option>Casual</option>
								<option>Work</option>
								<option>Active</option>
								<option>Date</option>
								<option>Travel</option>
								<option>Outdoors</option>
							</select>
						</label>
						<label>
							<span>Season</span>
							<select value={season} onChange={(event) => setSeason(event.target.value)}>
								<option value="">Optional</option>
								<option>Spring</option>
								<option>Summer</option>
								<option>Fall</option>
								<option>Winter</option>
							</select>
						</label>
						<button
							type="submit"
							className="save-look"
							disabled={!lookName.trim() || selectedIds.size === 0 || saveState === "saving"}
						>
							{saveState === "saving" ? "Saving…" : saveState === "saved" ? "Look saved" : "Save outfit"}
						</button>
						<span className="visually-hidden" role="status" aria-live="polite">
							{saveState === "saved" ? "Outfit saved." : ""}
						</span>
					</form>
				</section>
			) : null}
		</main>
	);
}
