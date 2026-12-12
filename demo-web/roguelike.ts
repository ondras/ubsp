import { bsp_generate, type TileType, TILE_CORRIDOR, TILE_ROOM, TILE_WALL } from "../src/bsp.ts";
import { mapAttributes, readMapOptions } from "./map-options.ts";


const FONT_SIZE = 16;
const COLORS = { "#": "#aaa", ".": "#888", "+": "saddlebrown" };

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const surrounding = [...directions, [-1, -1], [-1, 1], [1, -1], [1, 1]];

export function glyphAt(tiles: TileType[][], x: number, y: number) {
	const tile = tiles[y][x];
	if (tile == TILE_ROOM) { return "."; }
	if (tile == TILE_WALL) {
		const exposed = surrounding.some(([dx, dy]) => (tiles[y+dy]?.[x+dx] ?? TILE_WALL) != TILE_WALL);
		return exposed ? "#" : "";
	}
	const neighbors = directions.map(([dx, dy]) => tiles[y+dy]?.[x+dx] ?? TILE_WALL);
	const corridors = neighbors.filter(tile => tile == TILE_CORRIDOR);
	return neighbors.includes(TILE_ROOM) && corridors.length == 1 ? "+" : ".";
}

function renderMap(canvas: HTMLCanvasElement, element: HTMLElement) {
	const options = readMapOptions(element);
	const { mapWidth, mapHeight } = options;
	const tiles = Array.from({ length: mapHeight }, () => Array<TileType>(mapWidth).fill(TILE_WALL));
	bsp_generate({
		...options,
		minRoomWidth: 5, maxRoomWidth: 10, minRoomHeight: 3, maxRoomHeight: 10,
		random: Math.random,
		getTile: (x, y) => tiles[y][x],
		setTile(x, y, tile) { tiles[y][x] = tile; },
	});

	const ctx = canvas.getContext("2d")!;
	const font = `${FONT_SIZE}px monospace`;
	ctx.font = font;
	const cellWidth = ctx.measureText("#").width;
	canvas.width = Math.ceil(mapWidth * cellWidth);
	canvas.height = mapHeight * FONT_SIZE;
	ctx.font = font; // Resizing the canvas resets the context.
	ctx.textBaseline = "middle";
	ctx.fillStyle = "black";
	ctx.fillRect(0, 0, canvas.width, canvas.height);
	tiles.forEach((row, y) => {
		row.forEach((_, x) => {
			const glyph = glyphAt(tiles, x, y);
			if (!glyph) { return; }
			ctx.fillStyle = COLORS[glyph];
			ctx.fillText(glyph, x * cellWidth, (y + 0.5) * FONT_SIZE);
		});
	});
}

globalThis.customElements?.define("bsp-demo-roguelike", class RoguelikeDemo extends HTMLElement {
	static observedAttributes = mapAttributes;
	private canvas?: HTMLCanvasElement;

	connectedCallback() {
		if (!this.canvas) {
			this.canvas = document.createElement("canvas");
			renderMap(this.canvas, this);
		}
		this.append(this.canvas);
	}

	attributeChangedCallback(_name: string, previous: string | null, value: string | null) {
		if (this.canvas && previous != value) { renderMap(this.canvas, this); }
	}
});
