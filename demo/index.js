// ../src/bsp.ts
var CUT_NONE = 0;
var CUT_HORIZONTAL = 1;
var CUT_VERTICAL = 2;
var TILE_WALL = 0;
var TILE_ROOM = 1;
var TILE_CORRIDOR = 2;
function bsp_generate(config2) {
  if (config2.minRoomWidth + 2 > config2.mapWidth || config2.minRoomHeight + 2 > config2.mapHeight) {
    throw new Error("No room can be fitted");
  }
  const areas = [
    {
      x: 0,
      y: 0,
      width: config2.mapWidth,
      height: config2.mapHeight,
      cut: CUT_NONE
    }
  ];
  const maxAreas = 2 * config2.maxRooms - 1;
  let index = 0;
  while (index < areas.length) {
    if (areas.length + 2 > maxAreas) {
      break;
    }
    let newAreas = bsp_split(areas[index], config2);
    areas.push(...newAreas);
    index++;
  }
  while (areas.length > 0) {
    bsp_dig(areas.pop(), config2);
  }
}
function bsp_split(area, config2) {
  let verticalAllowed = area.width >= (config2.minRoomWidth + 2) * 2;
  let horizontalAllowed = area.height >= (config2.minRoomHeight + 2) * 2;
  if (verticalAllowed && horizontalAllowed) {
    let idealRatio = (config2.minRoomWidth + config2.maxRoomWidth) / (config2.minRoomHeight + config2.maxRoomHeight);
    let currentRatio = area.width / area.height;
    if (currentRatio > idealRatio) {
      return bsp_split_vertical(area, config2);
    } else {
      return bsp_split_horizontal(area, config2);
    }
  } else if (verticalAllowed) {
    return bsp_split_vertical(area, config2);
  } else if (horizontalAllowed) {
    return bsp_split_horizontal(area, config2);
  } else {
    return [];
  }
}
function bsp_split_vertical(area, config2) {
  let margin = config2.minRoomWidth + 2;
  let minSplit = area.x + margin;
  let maxSplit = area.x + area.width - margin;
  let cutPosition = randomInRange(minSplit, maxSplit, config2.random);
  area.cut = CUT_VERTICAL;
  area.cutPosition = cutPosition;
  return [
    {
      x: area.x,
      y: area.y,
      width: cutPosition - area.x,
      height: area.height,
      cut: 0
    },
    {
      x: cutPosition,
      y: area.y,
      width: area.x + area.width - cutPosition,
      height: area.height,
      cut: 0
    }
  ];
}
function bsp_split_horizontal(area, config2) {
  let margin = config2.minRoomHeight + 2;
  let minSplit = area.y + margin;
  let maxSplit = area.y + area.height - margin;
  let cutPosition = randomInRange(minSplit, maxSplit, config2.random);
  area.cut = CUT_HORIZONTAL;
  area.cutPosition = cutPosition;
  return [
    {
      x: area.x,
      y: area.y,
      width: area.width,
      height: cutPosition - area.y,
      cut: 0
    },
    {
      x: area.x,
      y: cutPosition,
      width: area.width,
      height: area.y + area.height - cutPosition,
      cut: 0
    }
  ];
}
function bsp_dig(area, config2) {
  switch (area.cut) {
    case CUT_NONE:
      return bsp_dig_room(area, config2);
    case CUT_VERTICAL:
      return bsp_dig_corridor_horizontal(area, config2);
    case CUT_HORIZONTAL:
      return bsp_dig_corridor_vertical(area, config2);
  }
}
function bsp_dig_room(area, config2) {
  config2.debugArea?.(area.x, area.y, area.width, area.height);
  let maxWidth = Math.min(area.width - 2, config2.maxRoomWidth);
  let maxHeight = Math.min(area.height - 2, config2.maxRoomHeight);
  let width = randomInRange(config2.minRoomWidth, maxWidth, config2.random);
  let height = randomInRange(config2.minRoomHeight, maxHeight, config2.random);
  let cx = Math.floor(area.width / 2);
  let cy = Math.floor(area.height / 2);
  let minX = Math.max(1, cx - width + 1);
  let minY = Math.max(1, cy - height + 1);
  let maxX = Math.min(cx, area.width - 1 - width);
  let maxY = Math.min(cy, area.height - 1 - height);
  let offsetX = randomInRange(minX, maxX, config2.random);
  let offsetY = randomInRange(minY, maxY, config2.random);
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      config2.setTile(area.x + offsetX + i, area.y + offsetY + j, TILE_ROOM);
    }
  }
}
function bsp_dig_corridor_horizontal(area, config2) {
  let cx = area.cutPosition;
  let cy = area.y + Math.floor(area.height / 2);
  bsp_dig_corridor_generic(cx, cy, 1, 0, config2);
}
function bsp_dig_corridor_vertical(area, config2) {
  let cx = area.x + Math.floor(area.width / 2);
  let cy = area.cutPosition;
  bsp_dig_corridor_generic(cx, cy, 0, 1, config2);
}
function bsp_dig_corridor_generic(cx, cy, sx, sy, config2) {
  config2.setTile(cx, cy, TILE_CORRIDOR);
  let offset = 1;
  while (1) {
    let x = cx + offset * sx;
    let y = cy + offset * sy;
    if (config2.getTile(x, y) != TILE_WALL) {
      break;
    }
    config2.setTile(x, y, TILE_CORRIDOR);
    offset++;
  }
  offset = 1;
  while (1) {
    let x = cx - offset * sx;
    let y = cy - offset * sy;
    if (config2.getTile(x, y) != TILE_WALL) {
      break;
    }
    config2.setTile(x, y, TILE_CORRIDOR);
    offset++;
  }
}
function randomInRange(min, max, random2) {
  return min + Math.floor(random2() * (max - min + 1));
}

// index.ts
var TILE_SIZE = 10;
var W = 40;
var H = 30;
var canvas = document.createElement("canvas");
canvas.width = W * TILE_SIZE;
canvas.height = H * TILE_SIZE;
document.body.append(canvas);
var ctx = canvas.getContext("2d");
var tiles = /* @__PURE__ */ new Map();
function getTile(x, y) {
  return tiles.get(`${x},${y}`) || TILE_WALL;
}
function setTile(x, y, tile) {
  tiles.set(`${x},${y}`, tile);
  ctx.fillStyle = tile == TILE_ROOM ? "red" : "lime";
  ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
}
function debugArea(x, y, width, height) {
  ctx.strokeStyle = "blue";
  ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
}
function random() {
  return Math.random();
}
var config = {
  getTile,
  setTile,
  mapWidth: W,
  mapHeight: H,
  random,
  debugArea,
  maxRooms: 8,
  minRoomWidth: 5,
  minRoomHeight: 3,
  maxRoomWidth: 10,
  maxRoomHeight: 10
};
bsp_generate(config);
