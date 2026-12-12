// map-options.ts
var mapAttributes = [
  "width",
  "height",
  "maxrooms"
];
function integerAttribute(element, name, minimum, fallback) {
  const value = Number(element.getAttribute(name));
  return Number.isSafeInteger(value) && value >= minimum ? value : fallback;
}
function readMapOptions(element) {
  return {
    mapWidth: integerAttribute(element, "width", 7, 40),
    mapHeight: integerAttribute(element, "height", 5, 25),
    maxRooms: integerAttribute(element, "maxrooms", 1, 8)
  };
}

// ../src/bsp.ts
var CUT_NONE = 0;
var CUT_HORIZONTAL = 1;
var CUT_VERTICAL = 2;
var TILE_WALL = 0;
var TILE_ROOM = 1;
var TILE_CORRIDOR = 2;
function bsp_generate(config) {
  if (config.minRoomWidth + 2 > config.mapWidth || config.minRoomHeight + 2 > config.mapHeight) {
    throw new Error("No room can be fitted");
  }
  const areas = [
    {
      x: 0,
      y: 0,
      width: config.mapWidth,
      height: config.mapHeight,
      cut: CUT_NONE
    }
  ];
  const maxAreas = 2 * config.maxRooms - 1;
  let index = 0;
  while (index < areas.length) {
    if (areas.length + 2 > maxAreas) {
      break;
    }
    let newAreas = bsp_split(areas[index], config);
    areas.push(...newAreas);
    index++;
  }
  while (areas.length > 0) {
    bsp_dig(areas.pop(), config);
  }
}
function bsp_split(area, config) {
  let verticalAllowed = area.width >= (config.minRoomWidth + 2) * 2;
  let horizontalAllowed = area.height >= (config.minRoomHeight + 2) * 2;
  if (verticalAllowed && horizontalAllowed) {
    let idealRatio = (config.minRoomWidth + config.maxRoomWidth) / (config.minRoomHeight + config.maxRoomHeight);
    let currentRatio = area.width / area.height;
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
function bsp_split_vertical(area, config) {
  let margin = config.minRoomWidth + 2;
  let minSplit = area.x + margin;
  let maxSplit = area.x + area.width - margin;
  let cutPosition = randomInRange(minSplit, maxSplit, config.random);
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
function bsp_split_horizontal(area, config) {
  let margin = config.minRoomHeight + 2;
  let minSplit = area.y + margin;
  let maxSplit = area.y + area.height - margin;
  let cutPosition = randomInRange(minSplit, maxSplit, config.random);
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
function bsp_dig(area, config) {
  switch (area.cut) {
    case CUT_NONE:
      return bsp_dig_room(area, config);
    case CUT_VERTICAL:
      return bsp_dig_corridor_horizontal(area, config);
    case CUT_HORIZONTAL:
      return bsp_dig_corridor_vertical(area, config);
  }
}
function bsp_dig_room(area, config) {
  config.debugArea?.(area.x, area.y, area.width, area.height);
  let maxWidth = Math.min(area.width - 2, config.maxRoomWidth);
  let maxHeight = Math.min(area.height - 2, config.maxRoomHeight);
  let width = randomInRange(config.minRoomWidth, maxWidth, config.random);
  let height = randomInRange(config.minRoomHeight, maxHeight, config.random);
  let cx = Math.floor(area.width / 2);
  let cy = Math.floor(area.height / 2);
  let minX = Math.max(1, cx - width + 1);
  let minY = Math.max(1, cy - height + 1);
  let maxX = Math.min(cx, area.width - 1 - width);
  let maxY = Math.min(cy, area.height - 1 - height);
  let offsetX = randomInRange(minX, maxX, config.random);
  let offsetY = randomInRange(minY, maxY, config.random);
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      config.setTile(area.x + offsetX + i, area.y + offsetY + j, TILE_ROOM);
    }
  }
}
function bsp_dig_corridor_horizontal(area, config) {
  let cx = area.cutPosition;
  let cy = area.y + Math.floor(area.height / 2);
  bsp_dig_corridor_generic(cx, cy, 1, 0, config);
}
function bsp_dig_corridor_vertical(area, config) {
  let cx = area.x + Math.floor(area.width / 2);
  let cy = area.cutPosition;
  bsp_dig_corridor_generic(cx, cy, 0, 1, config);
}
function bsp_dig_corridor_generic(cx, cy, sx, sy, config) {
  config.setTile(cx, cy, TILE_CORRIDOR);
  let offset = 1;
  while (1) {
    let x = cx + offset * sx;
    let y = cy + offset * sy;
    if (config.getTile(x, y) != TILE_WALL) {
      break;
    }
    config.setTile(x, y, TILE_CORRIDOR);
    offset++;
  }
  offset = 1;
  while (1) {
    let x = cx - offset * sx;
    let y = cy - offset * sy;
    if (config.getTile(x, y) != TILE_WALL) {
      break;
    }
    config.setTile(x, y, TILE_CORRIDOR);
    offset++;
  }
}
function randomInRange(min, max, random) {
  return min + Math.floor(random() * (max - min + 1));
}

// canvas.ts
var TILE_SIZE = 10;
function renderMap(canvas, element) {
  const options = readMapOptions(element);
  const { mapWidth, mapHeight } = options;
  canvas.width = mapWidth * TILE_SIZE;
  canvas.height = mapHeight * TILE_SIZE;
  const ctx = canvas.getContext("2d");
  const tiles = Array.from({
    length: mapHeight
  }, () => Array(mapWidth).fill(TILE_WALL));
  bsp_generate({
    ...options,
    minRoomWidth: 5,
    minRoomHeight: 3,
    maxRoomWidth: 10,
    maxRoomHeight: 10,
    random: Math.random,
    getTile: (x, y) => tiles[y][x],
    setTile(x, y, tile) {
      tiles[y][x] = tile;
      ctx.fillStyle = tile == TILE_ROOM ? "red" : "lime";
      ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    },
    debugArea(x, y, width, height) {
      ctx.strokeStyle = "blue";
      ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
    }
  });
}
var CanvasDemo = class extends HTMLElement {
  static observedAttributes = mapAttributes;
  canvas;
  connectedCallback() {
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      renderMap(this.canvas, this);
    }
    this.append(this.canvas);
  }
  attributeChangedCallback(_name, previous, value) {
    if (this.canvas && previous != value) {
      renderMap(this.canvas, this);
    }
  }
};
customElements.define("bsp-demo-canvas", CanvasDemo);

// roguelike.ts
var FONT_SIZE = 16;
var COLORS = {
  "#": "#aaa",
  ".": "#888",
  "+": "saddlebrown"
};
var directions = [
  [
    -1,
    0
  ],
  [
    1,
    0
  ],
  [
    0,
    -1
  ],
  [
    0,
    1
  ]
];
var surrounding = [
  ...directions,
  [
    -1,
    -1
  ],
  [
    -1,
    1
  ],
  [
    1,
    -1
  ],
  [
    1,
    1
  ]
];
function glyphAt(tiles, x, y) {
  const tile = tiles[y][x];
  if (tile == TILE_ROOM) {
    return ".";
  }
  if (tile == TILE_WALL) {
    const exposed = surrounding.some(([dx, dy]) => (tiles[y + dy]?.[x + dx] ?? TILE_WALL) != TILE_WALL);
    return exposed ? "#" : "";
  }
  const neighbors = directions.map(([dx, dy]) => tiles[y + dy]?.[x + dx] ?? TILE_WALL);
  const corridors = neighbors.filter((tile2) => tile2 == TILE_CORRIDOR);
  return neighbors.includes(TILE_ROOM) && corridors.length == 1 ? "+" : ".";
}
function renderMap2(canvas, element) {
  const options = readMapOptions(element);
  const { mapWidth, mapHeight } = options;
  const tiles = Array.from({
    length: mapHeight
  }, () => Array(mapWidth).fill(TILE_WALL));
  bsp_generate({
    ...options,
    minRoomWidth: 5,
    maxRoomWidth: 10,
    minRoomHeight: 3,
    maxRoomHeight: 10,
    random: Math.random,
    getTile: (x, y) => tiles[y][x],
    setTile(x, y, tile) {
      tiles[y][x] = tile;
    }
  });
  const ctx = canvas.getContext("2d");
  const font = `${FONT_SIZE}px monospace`;
  ctx.font = font;
  const cellWidth = ctx.measureText("#").width;
  canvas.width = Math.ceil(mapWidth * cellWidth);
  canvas.height = mapHeight * FONT_SIZE;
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  tiles.forEach((row, y) => {
    row.forEach((_, x) => {
      const glyph = glyphAt(tiles, x, y);
      if (!glyph) {
        return;
      }
      ctx.fillStyle = COLORS[glyph];
      ctx.fillText(glyph, x * cellWidth, (y + 0.5) * FONT_SIZE);
    });
  });
}
globalThis.customElements?.define("bsp-demo-roguelike", class RoguelikeDemo extends HTMLElement {
  static observedAttributes = mapAttributes;
  canvas;
  connectedCallback() {
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      renderMap2(this.canvas, this);
    }
    this.append(this.canvas);
  }
  attributeChangedCallback(_name, previous, value) {
    if (this.canvas && previous != value) {
      renderMap2(this.canvas, this);
    }
  }
});
