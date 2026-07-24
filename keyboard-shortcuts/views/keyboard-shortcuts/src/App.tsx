import type { NotionDataSourcePage } from "@notionhq/custom-blocks";
import { useDataSource, useTheme } from "@notionhq/custom-blocks/react";
import {
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

type DisplayMode = "light" | "dark";

type Shortcut = {
	id: string;
	action: string;
	shortcut: string;
	category: string;
	platform: string;
	favorite: boolean;
	archived: boolean;
	custom: boolean;
	url: string;
	page?: NotionDataSourcePage;
};

type KeyboardKey = {
	id: string;
	label: string;
	width?: number;
};

const KEYBOARD_ROWS: KeyboardKey[][] = [
	[
		{ id: "esc", label: "esc", width: 1.3 },
		{ id: "1", label: "1" },
		{ id: "2", label: "2" },
		{ id: "3", label: "3" },
		{ id: "4", label: "4" },
		{ id: "5", label: "5" },
		{ id: "6", label: "6" },
		{ id: "7", label: "7" },
		{ id: "8", label: "8" },
		{ id: "9", label: "9" },
		{ id: "0", label: "0" },
		{ id: "-", label: "-" },
		{ id: "=", label: "=" },
		{ id: "delete", label: "delete", width: 1.75 },
	],
	[
		{ id: "tab", label: "tab", width: 1.45 },
		..."qwertyuiop".split("").map((id) => ({ id, label: id.toUpperCase() })),
		{ id: "[", label: "[" },
		{ id: "]", label: "]" },
		{ id: "\\", label: "\\", width: 1.6 },
	],
	[
		{ id: "caps", label: "caps", width: 1.75 },
		..."asdfghjkl".split("").map((id) => ({ id, label: id.toUpperCase() })),
		{ id: ";", label: ";" },
		{ id: "'", label: "'" },
		{ id: "enter", label: "return", width: 2.15 },
	],
	[
		{ id: "shift", label: "shift", width: 2.25 },
		..."zxcvbnm".split("").map((id) => ({ id, label: id.toUpperCase() })),
		{ id: ",", label: "," },
		{ id: ".", label: "." },
		{ id: "/", label: "/" },
		{ id: "up", label: "↑" },
		{ id: "shift", label: "shift", width: 1.65 },
	],
	[
		{ id: "fn", label: "fn", width: 1.15 },
		{ id: "ctrl", label: "control", width: 1.35 },
		{ id: "option", label: "option", width: 1.35 },
		{ id: "cmd", label: "command", width: 1.55 },
		{ id: "space", label: "", width: 5.1 },
		{ id: "cmd", label: "command", width: 1.55 },
		{ id: "option", label: "option", width: 1.35 },
		{ id: "left", label: "←" },
		{ id: "down", label: "↓" },
		{ id: "right", label: "→" },
	],
];

const KEY_LABELS: Record<string, string> = {
	cmd: "⌘",
	option: "⌥",
	ctrl: "⌃",
	shift: "⇧",
	caps: "Caps",
	space: "Space",
	enter: "↵",
	delete: "⌫",
	tab: "⇥",
	esc: "Esc",
	up: "↑",
	down: "↓",
	left: "←",
	right: "→",
	fn: "Fn",
};

const TOKEN_PATTERN =
	/caps(?:\s*lock)?|command|cmd|control|ctrl|option|opt|alt|shift|return|enter|escape|esc|delete|backspace|space|tab|fn|up|down|left|right|slash|[a-z0-9]|[.,;'\\/=+\-`]/gi;

const DEMO_SHORTCUTS: Shortcut[] = [
	{
		id: "demo-hidden-files",
		action: "Show hidden files in Finder",
		shortcut: "cmd + shift + .",
		category: "Navigation",
		platform: "Mac",
		favorite: false,
		archived: false,
		custom: false,
		url: "",
	},
	{
		id: "demo-tabs",
		action: "Jump between tabs",
		shortcut: "cmd + [1,2,3,…]",
		category: "Navigation",
		platform: "Google Chrome",
		favorite: false,
		archived: false,
		custom: false,
		url: "",
	},
	{
		id: "demo-left",
		action: "Window Management: Left Half",
		shortcut: "opt + cmd + left",
		category: "Display",
		platform: "Raycast",
		favorite: true,
		archived: false,
		custom: true,
		url: "",
	},
	{
		id: "demo-finder",
		action: "Open Finder",
		shortcut: "caps + F",
		category: "Navigation",
		platform: "Raycast",
		favorite: true,
		archived: false,
		custom: true,
		url: "",
	},
	{
		id: "demo-search",
		action: "Search pages",
		shortcut: "cmd + shift + P",
		category: "Navigation",
		platform: "Notion",
		favorite: false,
		archived: false,
		custom: false,
		url: "",
	},
	{
		id: "demo-comment",
		action: "Quick switcher",
		shortcut: "cmd + K",
		category: "Navigation",
		platform: "Slack",
		favorite: false,
		archived: false,
		custom: false,
		url: "",
	},
	{
		id: "demo-devtools",
		action: "Developer tools",
		shortcut: "cmd + option + I",
		category: "Debugging",
		platform: "Google Chrome",
		favorite: false,
		archived: false,
		custom: false,
		url: "",
	},
	{
		id: "demo-terminal",
		action: "New terminal",
		shortcut: "cmd + shift + `",
		category: "Navigation",
		platform: "VSCode",
		favorite: false,
		archived: false,
		custom: false,
		url: "",
	},
];

function textValue(value: unknown): string {
	if (typeof value === "string") return value;
	if (typeof value === "number") return String(value);
	if (Array.isArray(value)) return value.join(", ");
	return "";
}

function rowToShortcut(page: NotionDataSourcePage): Shortcut {
	return {
		id: page.id,
		action: textValue(page.propertiesByKey.action),
		shortcut: textValue(page.propertiesByKey.shortcut),
		category: textValue(page.propertiesByKey.category) || "Other",
		platform: textValue(page.propertiesByKey.platform) || "Other",
		favorite: page.propertiesByKey.favorite === true,
		archived: page.propertiesByKey.archived === true,
		custom: page.propertiesByKey.custom === true,
		url: textValue(page.propertiesByKey.url),
		page,
	};
}

function normalizeToken(token: string): string {
	const value = token.toLocaleLowerCase();
	const aliases: Record<string, string> = {
		command: "cmd",
		control: "ctrl",
		opt: "option",
		alt: "option",
		return: "enter",
		escape: "esc",
		backspace: "delete",
		slash: "/",
	};
	return aliases[value] ?? value.replace(/\s+/g, "");
}

function shortcutTokens(shortcut: string): Set<string> {
	const tokens = new Set<string>();
	let source = shortcut
		.toLocaleLowerCase()
		.replace(/[“”]/g, '"')
		.replace(/[‘’]/g, "'")
		.replace(/\((?:on|while|when)\s+[^)]*\)/g, " ")
		.replace(/\bor\b/g, " ");

	source = source.replace(
		/\[\s*\d+(?:\s*,\s*\d+)+(?:\s*,\s*…)?\s*\]/g,
		(range) => range.replace(/[\[\],…]/g, " "),
	);

	if (/\[\s*or\s*\]/i.test(shortcut)) {
		tokens.add("[");
		tokens.add("]");
	}
	if (/(?:\+\s*\/\s*$|\bslash\b)/i.test(shortcut)) tokens.add("/");

	const quotedAliases = source.matchAll(/"([^"]{1,8})"/g);
	for (const match of quotedAliases) {
		for (const char of match[1].replace(/\s/g, "")) {
			if (/[a-z0-9]/.test(char)) tokens.add(char);
		}
	}

	source = source.replace(/[\[\]]/g, " ").replace(/\//g, " ");
	for (const match of source.matchAll(TOKEN_PATTERN)) {
		tokens.add(normalizeToken(match[0]));
	}
	return tokens;
}

function inputKey(event: KeyboardEvent): string | null {
	const aliases: Record<string, string> = {
		Meta: "cmd",
		Control: "ctrl",
		Alt: "option",
		Shift: "shift",
		CapsLock: "caps",
		" ": "space",
		Enter: "enter",
		Backspace: "delete",
		Delete: "delete",
		Escape: "esc",
		Tab: "tab",
		ArrowUp: "up",
		ArrowDown: "down",
		ArrowLeft: "left",
		ArrowRight: "right",
	};
	const value = aliases[event.key] ?? event.key.toLocaleLowerCase();
	return /^[a-z0-9]$/.test(value) || /[.,;'\\/=+\-`]/.test(value)
		? value
		: Object.values(aliases).includes(value)
			? value
			: null;
}

function displayKey(value: string): string {
	return KEY_LABELS[value] ?? value.toLocaleUpperCase();
}

function displayParts(shortcut: string): Array<{ label: string; alternative: boolean }> {
	const normalized = shortcut
		.replace(/[“”]/g, '"')
		.replace(/\bcmd\b/gi, "⌘")
		.replace(/\b(?:option|opt)\b/gi, "⌥")
		.replace(/\bctrl\b/gi, "⌃")
		.replace(/\bshift\b/gi, "⇧")
		.replace(/\bcaps\b/gi, "Caps")
		.replace(/\b(?:return|enter)\b/gi, "↵")
		.replace(/\b(?:delete|backspace)\b/gi, "⌫")
		.replace(/\bspace\b/gi, "Space")
		.replace(/\bup\b/gi, "↑")
		.replace(/\bdown\b/gi, "↓")
		.replace(/\bleft\b/gi, "←")
		.replace(/\bright\b/gi, "→")
		.replace(/\bslash\b/gi, "/")
		.replace(/\[1,2,3,…\]/g, "1…9")
		.replace(/\((?:on|while|when)\s+[^)]*\)/gi, "");

	const parts: Array<{ label: string; alternative: boolean }> = [];
	for (const chordPart of normalized.split(/\s*\+\s*/)) {
		if (chordPart.trim() === "/") {
			parts.push({ label: "/", alternative: false });
			continue;
		}
		const alternatives = chordPart.split(/\s*(?:\/|\bor\b)\s*/i).filter(Boolean);
		alternatives.forEach((label, index) => {
			parts.push({ label: label.trim().replace(/^"|"$/g, ""), alternative: index > 0 });
		});
	}
	return parts.filter((part) => part.label);
}

function platformClass(platform: string): string {
	return `platform-${platform.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function SearchIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="7" cy="7" r="4.5" />
			<path d="m10.5 10.5 3 3" />
		</svg>
	);
}

function StarIcon({ filled }: { filled: boolean }) {
	return (
		<svg viewBox="0 0 20 20" aria-hidden="true">
			<path
				d="m10 2.4 2.24 4.54 5.01.73-3.62 3.53.85 4.99L10 13.83l-4.48 2.36.85-4.99-3.62-3.53 5.01-.73L10 2.4Z"
				fill={filled ? "currentColor" : "none"}
			/>
		</svg>
	);
}

function ShortcutKeys({ shortcut }: { shortcut: string }) {
	return (
		<span className="key-rail" aria-label={shortcut}>
			{displayParts(shortcut).map((part, index) => (
				<span className="display-key" key={`${part.label}-${index}`}>
					{part.alternative ? <span className="key-or">or</span> : null}
					<kbd>{part.label}</kbd>
				</span>
			))}
		</span>
	);
}

function Keyboard({
	counts,
	shortcutsByKey,
	selectedKey,
	pressedKeys,
	onSelect,
}: {
	counts: Map<string, number>;
	shortcutsByKey: Map<string, Shortcut[]>;
	selectedKey: string | null;
	pressedKeys: Set<string>;
	onSelect: (key: string) => void;
}) {
	const [hoveredKey, setHoveredKey] = useState<string | null>(null);
	const hoveredShortcuts = hoveredKey
		? (shortcutsByKey.get(hoveredKey) ?? [])
		: [];
	const previewLimit = 4;

	return (
		<div className="keyboard-stage">
			<div className="keyboard-scroll">
				<div className="keyboard" role="group" aria-label="Interactive keyboard">
					{KEYBOARD_ROWS.map((row, rowIndex) => (
						<div className="keyboard-row" key={rowIndex}>
							{row.map((key, keyIndex) => {
								const count = counts.get(key.id) ?? 0;
								const active = selectedKey === key.id;
								const pressed = pressedKeys.has(key.id);
								const hovered = hoveredKey === key.id;
								return (
									<button
										type="button"
										key={`${key.id}-${keyIndex}`}
										className={`keyboard-key${count ? " has-shortcuts" : ""}${active ? " is-selected" : ""}${pressed ? " is-pressed" : ""}${hovered ? " is-hovered" : ""}`}
										style={
											{ "--key-width": key.width ?? 1 } as React.CSSProperties
										}
										onClick={() => onSelect(key.id)}
										onMouseEnter={() => setHoveredKey(key.id)}
										onMouseLeave={() => setHoveredKey(null)}
										onFocus={() => setHoveredKey(key.id)}
										onBlur={() => setHoveredKey(null)}
										aria-pressed={active}
										aria-describedby="keyboard-key-preview"
										aria-label={`${key.label || "space"}, ${count} ${count === 1 ? "shortcut" : "shortcuts"}`}
									>
										<span>{key.label}</span>
										{count ? <small>{count}</small> : null}
									</button>
								);
							})}
						</div>
					))}
				</div>
			</div>

			<div
				className={`key-preview${hoveredKey ? " is-active" : ""}`}
				id="keyboard-key-preview"
				aria-live="polite"
			>
				<div className="key-preview-lead">
					{hoveredKey ? (
						<>
							<kbd>{displayKey(hoveredKey)}</kbd>
							<span>
								{hoveredShortcuts.length}{" "}
								{hoveredShortcuts.length === 1 ? "shortcut" : "shortcuts"}
							</span>
						</>
					) : (
						<span>Hover a key to preview its shortcuts</span>
					)}
				</div>

				{hoveredKey ? (
					hoveredShortcuts.length > 0 ? (
						<div className="key-preview-list">
							{hoveredShortcuts.slice(0, previewLimit).map((shortcut) => (
								<div className="key-preview-item" key={shortcut.id}>
									<span>{shortcut.action}</span>
									<ShortcutKeys shortcut={shortcut.shortcut} />
								</div>
							))}
							{hoveredShortcuts.length > previewLimit ? (
								<span className="key-preview-more">
									+{hoveredShortcuts.length - previewLimit} more
								</span>
							) : null}
						</div>
					) : (
						<span className="key-preview-empty">No shortcuts use this key.</span>
					)
				) : null}
			</div>
		</div>
	);
}

export function App() {
	const theme = useTheme();
	const { items, isLoading, error, propertySchemasByKey } = useDataSource(
		"shortcuts",
		{ limit: 999 },
	);

	return (
		<ShortcutLibrary
			displayMode={theme === "dark" ? "dark" : "light"}
			items={items}
			isLoading={isLoading}
			errorMessage={error?.message}
			isBound={Boolean(propertySchemasByKey.action)}
		/>
	);
}

export function ShortcutLibrary({
	displayMode,
	items,
	isLoading,
	errorMessage,
	isBound,
}: {
	displayMode: DisplayMode;
	items: NotionDataSourcePage[];
	isLoading: boolean;
	errorMessage?: string;
	isBound: boolean;
}) {
	const searchRef = useRef<HTMLInputElement>(null);
	const [query, setQuery] = useState("");
	const deferredQuery = useDeferredValue(query);
	const [platform, setPlatform] = useState("All");
	const [favoritesOnly, setFavoritesOnly] = useState(false);
	const [selectedKey, setSelectedKey] = useState<string | null>(null);
	const [visibleLimit, setVisibleLimit] = useState(12);
	const [pressedKeys, setPressedKeys] = useState(() => new Set<string>());
	const [favoriteOverrides, setFavoriteOverrides] = useState<
		Record<string, boolean>
	>({});
	const [savingId, setSavingId] = useState<string | null>(null);
	const [writeError, setWriteError] = useState<string | null>(null);

	const shortcuts = useMemo(() => {
		const fromDatabase = items
			.map(rowToShortcut)
			.filter(
				(shortcut) =>
					!shortcut.archived && shortcut.action && shortcut.shortcut,
			);
		return fromDatabase.length === 0 && import.meta.env.DEV
			? DEMO_SHORTCUTS
			: fromDatabase;
	}, [items]);

	const shortcutTokensById = useMemo(() => {
		const map = new Map<string, Set<string>>();
		for (const shortcut of shortcuts) {
			map.set(shortcut.id, shortcutTokens(shortcut.shortcut));
		}
		return map;
	}, [shortcuts]);

	const keyCounts = useMemo(() => {
		const counts = new Map<string, number>();
		for (const tokens of shortcutTokensById.values()) {
			for (const token of tokens) {
				counts.set(token, (counts.get(token) ?? 0) + 1);
			}
		}
		return counts;
	}, [shortcutTokensById]);

	const shortcutsByKey = useMemo(() => {
		const matches = new Map<string, Shortcut[]>();
		for (const shortcut of shortcuts) {
			for (const token of shortcutTokensById.get(shortcut.id) ?? []) {
				const keyShortcuts = matches.get(token) ?? [];
				keyShortcuts.push(shortcut);
				matches.set(token, keyShortcuts);
			}
		}
		for (const keyShortcuts of matches.values()) {
			keyShortcuts.sort(
				(a, b) =>
					Number(b.favorite) - Number(a.favorite) ||
					a.action.localeCompare(b.action),
			);
		}
		return matches;
	}, [shortcutTokensById, shortcuts]);

	const platforms = useMemo(() => {
		const counts = new Map<string, number>();
		for (const shortcut of shortcuts) {
			counts.set(shortcut.platform, (counts.get(shortcut.platform) ?? 0) + 1);
		}
		return [
			{ name: "All", count: shortcuts.length },
			...[...counts.entries()]
				.sort(([, a], [, b]) => b - a)
				.map(([name, count]) => ({ name, count })),
		];
	}, [shortcuts]);

	const visibleShortcuts = useMemo(() => {
		const needle = deferredQuery.trim().toLocaleLowerCase();
		return shortcuts
			.filter((shortcut) => {
				const favorite = favoriteOverrides[shortcut.id] ?? shortcut.favorite;
				if (favoritesOnly && !favorite) return false;
				if (platform !== "All" && shortcut.platform !== platform) return false;
				if (
					selectedKey &&
					!shortcutTokensById.get(shortcut.id)?.has(selectedKey)
				) {
					return false;
				}
				if (!needle) return true;
				return [
					shortcut.action,
					shortcut.shortcut,
					shortcut.category,
					shortcut.platform,
				]
					.join(" ")
					.toLocaleLowerCase()
					.includes(needle);
			})
			.sort(
				(a, b) =>
					Number(favoriteOverrides[b.id] ?? b.favorite) -
						Number(favoriteOverrides[a.id] ?? a.favorite) ||
					a.action.localeCompare(b.action),
			);
	}, [
		deferredQuery,
		favoriteOverrides,
		favoritesOnly,
		platform,
		selectedKey,
		shortcutTokensById,
		shortcuts,
	]);

	const toggleFavorite = useCallback(
		async (shortcut: Shortcut) => {
			const current = favoriteOverrides[shortcut.id] ?? shortcut.favorite;
			const next = !current;
			setWriteError(null);
			setFavoriteOverrides((overrides) => ({
				...overrides,
				[shortcut.id]: next,
			}));

			if (!shortcut.page) return;
			setSavingId(shortcut.id);
			const result = await shortcut.page.update({
				properties: {
					favorite: { type: "checkbox", checkbox: next },
				},
			});
			setSavingId(null);

			if (result.status === "error") {
				setFavoriteOverrides((overrides) => ({
					...overrides,
					[shortcut.id]: current,
				}));
				setWriteError("Starred wasn't saved. Check the Starred binding.");
			}
		},
		[favoriteOverrides],
	);

	useEffect(() => {
		setVisibleLimit(12);
	}, [deferredQuery, favoritesOnly, platform, selectedKey]);

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			const target = event.target as HTMLElement | null;
			const isTyping =
				target?.tagName === "INPUT" ||
				target?.tagName === "TEXTAREA" ||
				target?.isContentEditable;
			if (isTyping) {
				if (event.key === "Escape") {
					searchRef.current?.blur();
					setQuery("");
				}
				return;
			}

			const key = inputKey(event);
			if (!key) return;
			setSelectedKey(key);
			setPressedKeys((current) => new Set(current).add(key));
		}

		function onKeyUp(event: KeyboardEvent) {
			const key = inputKey(event);
			if (!key) return;
			setPressedKeys((current) => {
				const next = new Set(current);
				next.delete(key);
				return next;
			});
		}

		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("keyup", onKeyUp);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("keyup", onKeyUp);
		};
	}, []);

	function selectKey(key: string) {
		setSelectedKey((current) => (current === key ? null : key));
	}

	const showingDemo = items.length === 0 && import.meta.env.DEV;
	const selectedCount = selectedKey ? (keyCounts.get(selectedKey) ?? 0) : 0;

	return (
		<main
			className="shortcut-library"
			data-display-mode={displayMode}
			aria-label="Keyboard shortcuts"
		>
			<header className="library-header">
				<div className="title-row">
					<div>
						<h1>Keyboard shortcuts</h1>
						<p>
							{selectedKey
								? `${selectedCount} ${selectedCount === 1 ? "command uses" : "commands use"} ${displayKey(selectedKey)}`
								: `Press a key to explore ${shortcuts.length} commands`}
						</p>
					</div>
					{selectedKey ? (
						<button
							type="button"
							className="clear-key"
							onClick={() => setSelectedKey(null)}
						>
							Clear key
						</button>
					) : null}
				</div>

				<div className="toolbar">
					<label className="search-field">
						<span className="visually-hidden">Search shortcuts</span>
						<SearchIcon />
						<input
							ref={searchRef}
							type="search"
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder="Find a command..."
							autoComplete="off"
						/>
						{query ? (
							<button
								type="button"
								className="clear-search"
								onClick={() => {
									setQuery("");
									searchRef.current?.focus();
								}}
								aria-label="Clear search"
							>
								×
							</button>
						) : null}
					</label>
					<button
						type="button"
						className={`favorites-filter${favoritesOnly ? " is-active" : ""}`}
						onClick={() => setFavoritesOnly((value) => !value)}
						aria-pressed={favoritesOnly}
					>
						<StarIcon filled={favoritesOnly} />
						<span>Starred</span>
					</button>
				</div>

				<nav className="platform-list" aria-label="Shortcut platforms">
					{platforms.map((item) => (
						<button
							type="button"
							key={item.name}
							className={platform === item.name ? "is-active" : ""}
							onClick={() => setPlatform(item.name)}
							aria-pressed={platform === item.name}
						>
							{item.name}
							<span>{item.count}</span>
						</button>
					))}
				</nav>
			</header>

			<section className="keyboard-panel" aria-labelledby="keyboard-heading">
				<div className="keyboard-heading">
					<span id="keyboard-heading">Try the keyboard</span>
					<span>Hover to preview. Click to filter.</span>
				</div>
				<Keyboard
					counts={keyCounts}
					shortcutsByKey={shortcutsByKey}
					selectedKey={selectedKey}
					pressedKeys={pressedKeys}
					onSelect={selectKey}
				/>
			</section>

			<section className="results" aria-labelledby="results-heading">
				<div className="results-heading">
					<h2 id="results-heading">
						{selectedKey ? `Using ${displayKey(selectedKey)}` : "All shortcuts"}
					</h2>
					<span>{visibleShortcuts.length}</span>
				</div>

				{errorMessage ? (
					<div className="state-message" role="alert">
						<strong>Shortcuts couldn't load.</strong>
						<span>{errorMessage}</span>
					</div>
				) : isLoading && shortcuts.length === 0 ? (
					<div className="shortcut-skeleton" aria-label="Loading shortcuts">
						<span />
						<span />
						<span />
					</div>
				) : !isBound && !showingDemo && shortcuts.length === 0 ? (
					<div className="state-message">
						<strong>Connect the Keyboard Shortcuts database.</strong>
						<span>
							Map Name, Shortcut, Tag, Platform, Starred, Archived, Custom,
							and URL.
						</span>
					</div>
				) : visibleShortcuts.length === 0 ? (
					<div className="state-message">
						<strong>No shortcuts match.</strong>
						<span>Choose another key or clear the active filters.</span>
						<button
							type="button"
							onClick={() => {
								setQuery("");
								setPlatform("All");
								setFavoritesOnly(false);
								setSelectedKey(null);
							}}
						>
							Clear filters
						</button>
					</div>
				) : (
					<ul className="shortcut-list" aria-label="Matching shortcuts">
						{visibleShortcuts.slice(0, visibleLimit).map((shortcut) => {
							const isFavorite =
								favoriteOverrides[shortcut.id] ?? shortcut.favorite;
							return (
								<li key={shortcut.id}>
									<div className="shortcut-copy">
										<span className="action-name">{shortcut.action}</span>
										<div className="shortcut-meta">
											<span
												className={`platform-label ${platformClass(shortcut.platform)}`}
											>
												{shortcut.platform}
											</span>
											<span>{shortcut.category}</span>
											{shortcut.custom ? <span>Custom</span> : null}
										</div>
									</div>
									<ShortcutKeys shortcut={shortcut.shortcut} />
									<button
										type="button"
										className={`favorite-button${isFavorite ? " is-active" : ""}`}
										onClick={() => void toggleFavorite(shortcut)}
										disabled={savingId === shortcut.id}
										aria-label={
											isFavorite
												? `Remove ${shortcut.action} from starred`
												: `Add ${shortcut.action} to starred`
										}
										aria-pressed={isFavorite}
									>
										<StarIcon filled={isFavorite} />
									</button>
								</li>
							);
						})}
					</ul>
				)}

				{!errorMessage && visibleShortcuts.length > visibleLimit ? (
					<button
						type="button"
						className="load-more"
						onClick={() => setVisibleLimit((limit) => limit + 12)}
					>
						Show {Math.min(12, visibleShortcuts.length - visibleLimit)} more
					</button>
				) : null}
			</section>

			{writeError ? (
				<p className="write-error" role="alert">
					{writeError}
				</p>
			) : null}
		</main>
	);
}
