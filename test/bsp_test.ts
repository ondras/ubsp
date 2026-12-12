import assert from "node:assert/strict";
import { bsp_generate, type Config, TILE_CORRIDOR, TILE_ROOM, TILE_WALL, type TileType } from "../src/bsp.ts";

function createMap(mapWidth: number, mapHeight: number) {
	const tiles = Array.from({ length: mapHeight }, () => Array<TileType>(mapWidth).fill(TILE_WALL));
	function checkPosition(x: number, y: number) {
		assert(Number.isInteger(x) && x >= 0 && x < mapWidth, `x outside map: ${x}`);
		assert(Number.isInteger(y) && y >= 0 && y < mapHeight, `y outside map: ${y}`);
	}
	const config: Config = {
		mapWidth, mapHeight, maxRooms: 8,
		minRoomWidth: 2, maxRoomWidth: 2,
		minRoomHeight: 1, maxRoomHeight: 1,
		random: () => 0.5,
		getTile(x, y) {
			checkPosition(x, y);
			return tiles[y][x];
		},
		setTile(x, y, tile) {
			checkPosition(x, y);
			tiles[y][x] = tile;
		},
	};
	return { config, tiles };
}

function render(tiles: TileType[][]) {
	const symbols = { [TILE_WALL]: "#", [TILE_ROOM]: ".", [TILE_CORRIDOR]: "+" };
	return tiles.map(row => row.map(tile => symbols[tile]).join(""));
}

Deno.test("rejects maps missing room for either wall margin", () => {
	for (const [width, height] of [[3, 10], [10, 2]]) {
		const { config } = createMap(width, height);
		assert.throws(() => bsp_generate(config), /No room can be fitted/);
	}
});

Deno.test("fits one room on the smallest allowed map", () => {
	const { config, tiles } = createMap(4, 3);
	bsp_generate(config);
	assert.deepEqual(render(tiles), ["####", "#..#", "####"]);
});

Deno.test("connects rooms across a vertical cut", () => {
	const { config, tiles } = createMap(8, 3);
	bsp_generate(config);
	assert.deepEqual(render(tiles), ["########", "#..++..#", "########"]);
});

Deno.test("connects rooms across a horizontal cut", () => {
	const { config, tiles } = createMap(4, 6);
	bsp_generate(config);
	assert.deepEqual(render(tiles), ["####", "#..#", "##+#", "##+#", "#..#", "####"]);
});

Deno.test("room dimensions include both ends of the configured ranges", () => {
	for (const [roll, width, height] of [[0, 2, 1], [0.999, 5, 3]]) {
		const { config, tiles } = createMap(12, 10);
		bsp_generate({ ...config, maxRooms: 1, maxRoomWidth: 5, maxRoomHeight: 3, random: () => roll });
		const roomRows = tiles.filter(row => row.includes(TILE_ROOM));
		assert.equal(roomRows.length, height);
		for (const row of roomRows) {
			assert.equal(row.filter(tile => tile == TILE_ROOM).length, width);
		}
		assert(!tiles.flat().includes(TILE_CORRIDOR));
	}
});

Deno.test("nested cuts respect the room limit and leave every floor tile reachable", () => {
	const { config, tiles } = createMap(40, 30);
	const maxRooms = 7;
	let rooms = 0;
	bsp_generate({ ...config, maxRooms, debugArea() { rooms++; } });
	assert.equal(rooms, maxRooms);
	const floor = tiles.flat().filter(tile => tile != TILE_WALL);
	assert.equal(floor.filter(tile => tile == TILE_ROOM).length, maxRooms * 2);

	const y = tiles.findIndex(row => row.includes(TILE_ROOM));
	const pending = [[tiles[y].indexOf(TILE_ROOM), y]];
	const seen = new Set<string>();
	while (pending.length) {
		const [x, y] = pending.pop()!;
		const key = `${x},${y}`;
		if (seen.has(key) || config.getTile(x, y) == TILE_WALL) { continue; }
		assert(x > 0 && x < config.mapWidth - 1 && y > 0 && y < config.mapHeight - 1, `open border at ${key}`);
		seen.add(key);
		pending.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
	}
	assert.equal(seen.size, floor.length);
});
