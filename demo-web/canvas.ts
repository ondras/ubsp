import { bsp_generate, type TileType, TILE_WALL, TILE_ROOM } from "../src/bsp.ts";


const TILE_SIZE = 10;

function renderMap(canvas: HTMLCanvasElement, mapWidth: number, mapHeight: number, maxRooms: number) {
	canvas.width = mapWidth*TILE_SIZE;
	canvas.height = mapHeight*TILE_SIZE;
	const ctx = canvas.getContext("2d")!;
	const tiles = Array.from({ length: mapHeight }, () => Array<TileType>(mapWidth).fill(TILE_WALL));
	bsp_generate({
		mapWidth, mapHeight, maxRooms,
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
	private canvas?: HTMLCanvasElement;

	connectedCallback() {
		if (this.canvas) { return; }
		const canvas = document.createElement("canvas");
		const width = Number(this.getAttribute("width")) || 40;
		const height = Number(this.getAttribute("height")) || 25;
		const maxRooms = Number(this.getAttribute("maxrooms")) || 8;
		renderMap(canvas, width, height, maxRooms);
		this.append(canvas);
		this.canvas = canvas;
	}
}

customElements.define("bsp-demo-canvas", CanvasDemo);
