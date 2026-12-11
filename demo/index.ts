import { bsp_generate, Config, TileType, TILE_WALL, TILE_ROOM } from "../src/bsp.ts";


const TILE_SIZE = 10;
const W = 40;
const H = 30;
let canvas = document.createElement("canvas");
canvas.width = W*TILE_SIZE;
canvas.height = H*TILE_SIZE;
document.body.append(canvas);
let ctx = canvas.getContext("2d")!;

let tiles = new Map<string, TileType>();


function getTile(x: number, y: number): TileType {
  return tiles.get(`${x},${y}`) || TILE_WALL;
}

function setTile(x: number, y: number, tile: TileType) {
//  console.log("setTile", x, y, tile);
  tiles.set(`${x},${y}`, tile);
  ctx.fillStyle = (tile == TILE_ROOM ? "red" : "lime");
  ctx.fillRect(x*TILE_SIZE, y*TILE_SIZE, TILE_SIZE, TILE_SIZE);
}

function debugArea(x: number, y: number, width: number, height: number) {
  ctx.strokeStyle = "blue";
  ctx.strokeRect(x*TILE_SIZE, y*TILE_SIZE, width*TILE_SIZE, height*TILE_SIZE);
}

function random() { return Math.random(); }

const config: Config = {
  getTile, setTile, mapWidth: W, mapHeight: H,
  random, debugArea,
  maxRooms: 8,
  minRoomWidth: 5, minRoomHeight: 3,
  maxRoomWidth: 10, maxRoomHeight: 10,
}
bsp_generate(config);
