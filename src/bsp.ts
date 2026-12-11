const CUT_NONE = 0;
const CUT_HORIZONTAL = 1;
const CUT_VERTICAL = 2;
type CutType = typeof CUT_NONE | typeof CUT_HORIZONTAL | typeof CUT_VERTICAL;

export const TILE_WALL = 0;
export const TILE_ROOM = 1;
export const TILE_CORRIDOR = 2;
export type TileType = typeof TILE_WALL | typeof TILE_ROOM | typeof TILE_CORRIDOR;

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
  cut: CutType;
  cutPosition?: number;
}

export interface Config {
  getTile(x: number, y: number): TileType;
  setTile(x: number, y: number, tile: TileType): void;
  debugArea?(x: number, y: number, width: number, height: number): void;
  maxRooms: number;
  mapWidth: number;
  mapHeight: number;
  minRoomWidth: number;
  maxRoomWidth: number;
  minRoomHeight: number;
  maxRoomHeight: number;
  random(): number;
}

export function bsp_generate(config: Config) {
  if (config.minRoomWidth + 2 > config.mapWidth || config.minRoomHeight + 2 > config.mapHeight) {
    throw new Error("No room can be fitted");
  }

  const areas: Area[] = [{
    x: 0,
    y: 0,
    width: config.mapWidth,
    height: config.mapHeight,
    cut: CUT_NONE
  }];

  const maxAreas = 2*config.maxRooms - 1;
  let index = 0;

  while (index < areas.length) {
    if (areas.length + 2 > maxAreas) { break; } // no free space in stack
    let newAreas = bsp_split(areas[index], config);
    areas.push(...newAreas);
    index++;
  }

  while (areas.length > 0) {
    bsp_dig(areas.pop()!, config);
  }
}

function bsp_split(area: Area, config: Config): Area[] {
  let verticalAllowed = area.width >= (config.minRoomWidth + 2) * 2;
  let horizontalAllowed = area.height >= (config.minRoomHeight + 2) * 2;

  if (verticalAllowed && horizontalAllowed) {
    let idealRatio = (config.minRoomWidth + config.maxRoomWidth) / (config.minRoomHeight + config.maxRoomHeight);
    let currentRatio = area.width/area.height;
    if (currentRatio > idealRatio) {
      return bsp_split_vertical(area, config);
    } else {
      return bsp_split_horizontal(area, config);
    }
  } else if (verticalAllowed) {
    return bsp_split_vertical(area, config);
  } else if (horizontalAllowed) {
    return bsp_split_horizontal(area, config);
  } else {
    return [];
  }
}

function bsp_split_vertical(area: Area, config: Config): Area[] {
  let margin = config.minRoomWidth + 2;
  let minSplit = area.x + margin;
  let maxSplit = area.x + area.width - margin;
  let cutPosition = randomInRange(minSplit, maxSplit, config.random);
  area.cut = CUT_VERTICAL;
  area.cutPosition = cutPosition;
  return [
    {x: area.x, y: area.y, width: cutPosition - area.x, height: area.height, cut: 0},
    {x: cutPosition, y: area.y, width: area.x+area.width-cutPosition, height: area.height, cut: 0}
  ];
}

function bsp_split_horizontal(area: Area, config: Config): Area[] {
  let margin = config.minRoomHeight + 2;
  let minSplit = area.y + margin;
  let maxSplit = area.y + area.height - margin;
  let cutPosition = randomInRange(minSplit, maxSplit, config.random);
  area.cut = CUT_HORIZONTAL;
  area.cutPosition = cutPosition;
  return [
    {x: area.x, y: area.y, width: area.width, height: cutPosition - area.y, cut: 0},
    {x: area.x, y: cutPosition, width: area.width, height: area.y+area.height-cutPosition, cut: 0}
  ];
}

function bsp_dig(area: Area, config: Config) {
  switch (area.cut) {
    case CUT_NONE: return bsp_dig_room(area, config);
    case CUT_VERTICAL: return bsp_dig_corridor_horizontal(area, config);
    case CUT_HORIZONTAL: return bsp_dig_corridor_vertical(area, config);
  }
}

function bsp_dig_room(area: Area, config: Config) {
  config.debugArea?.(area.x, area.y, area.width, area.height);
  let maxWidth = Math.min(area.width-2, config.maxRoomWidth);
  let maxHeight = Math.min(area.height-2, config.maxRoomHeight);

  let width = randomInRange(config.minRoomWidth, maxWidth, config.random);
  let height = randomInRange(config.minRoomHeight, maxHeight, config.random);

  let cx = Math.floor(area.width/2);
  let cy = Math.floor(area.height/2);

  let minX = Math.max(1, cx - width + 1);
  let minY = Math.max(1, cy - height + 1);
  let maxX = Math.min(cx, area.width - 1 - width);
  let maxY = Math.min(cy, area.height - 1 - height);
  let offsetX = randomInRange(minX, maxX, config.random);
  let offsetY = randomInRange(minY, maxY, config.random);

  for (let i=0;i<width;i++) {
    for (let j=0;j<height;j++) {
      config.setTile(area.x+offsetX+i, area.y+offsetY+j, TILE_ROOM);
    }
  }
}

function bsp_dig_corridor_horizontal(area: Area, config: Config) {
  let cx = area.cutPosition!;
  let cy = area.y + Math.floor(area.height/2);
  bsp_dig_corridor_generic(cx, cy, 1, 0, config);
}

function bsp_dig_corridor_vertical(area: Area, config: Config) {
  let cx = area.x + Math.floor(area.width/2);
  let cy = area.cutPosition!;
  bsp_dig_corridor_generic(cx, cy, 0, 1, config);
}

function bsp_dig_corridor_generic(cx: number, cy: number, sx: number, sy: number, config: Config) {
  config.setTile(cx, cy, TILE_CORRIDOR);

  let offset = 1;
  while (1) {
    let x = cx + offset*sx;
    let y = cy + offset*sy;
    if (config.getTile(x, y) != TILE_WALL) { break; }
    config.setTile(x, y, TILE_CORRIDOR);
    offset++;
  }

  offset = 1;
  while (1) {
    let x = cx - offset*sx;
    let y = cy - offset*sy;
    if (config.getTile(x, y) != TILE_WALL) { break; }
    config.setTile(x, y, TILE_CORRIDOR);
    offset++
  }
}

function randomInRange(min: number, max: number, random: () => number) {
  return min + Math.floor(random()*(max-min+1));
}
