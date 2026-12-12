import { mapAttributes, readMapOptions } from "./map-options.ts";
import { bsp_generate, type TileType, TILE_WALL, TILE_ROOM } from "../src/bsp.ts";

const TILE_SIZE = 10;

function renderMap(canvas: HTMLCanvasElement, element: HTMLElement) {
	const options = readMapOptions(element);
	const { mapWidth, mapHeight } = options;
	canvas.width = mapWidth*TILE_SIZE;
	canvas.height = mapHeight*TILE_SIZE;
	const ctx = canvas.getContext("2d")!;
	const tiles = Array.from({ length: mapHeight }, () => Array<TileType>(mapWidth).fill(TILE_WALL));
	bsp_generate({
		...options,
		minRoomWidth: 5, minRoomHeight: 3, maxRoomWidth: 10, maxRoomHeight: 10,
		random: Math.random,
		getTile: (x, y) => tiles[y][x],
		setTile(x, y, tile) {
			tiles[y][x] = tile;
			ctx.fillStyle = tile == TILE_ROOM ? "red" : "lime";
			ctx.fillRect(x*TILE_SIZE, y*TILE_SIZE, TILE_SIZE, TILE_SIZE);
		},
		debugArea(x, y, width, height) {
			ctx.strokeStyle = "blue";
			ctx.strokeRect(x*TILE_SIZE, y*TILE_SIZE, width*TILE_SIZE, height*TILE_SIZE);
		},
	});
}

class CanvasDemo extends HTMLElement {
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
}

customElements.define("bsp-demo-canvas", CanvasDemo);
