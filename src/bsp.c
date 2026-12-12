#include "bsp.h"

#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define MAX(a, b) ((a) > (b) ? (a) : (b))

typedef enum { CUT_NONE, CUT_HORIZONTAL, CUT_VERTICAL } cut_type;

typedef struct {
  int x;
  int y;
  int width;
  int height;
  cut_type cut;
  int cut_position; // only valid if cut != CUT_NONE
} bsp_area;

#define MAX_AREAS 64

static int bsp_split(bsp_area *area, bsp_area *new_areas, const bsp_config *config);
static int bsp_split_vertical(bsp_area *area, bsp_area *new_areas, const bsp_config *config);
static int bsp_split_horizontal(bsp_area *area, bsp_area *new_areas, const bsp_config *config);

static void bsp_dig(const bsp_area *area, const bsp_config *config);
static void bsp_dig_room(const bsp_area *area, const bsp_config *config);
static void bsp_dig_corridor_vertical(const bsp_area *area, const bsp_config *config);
static void bsp_dig_corridor_horizontal(const bsp_area *area, const bsp_config *config);
static void bsp_dig_corridor_generic(int cx, int cy, int sx, int sy, const bsp_config *config);

static int random_in_range(int min, int max, float (*random)(void)) {
  return min + (int)((*random)()*(max-min+1));
}


int bsp_generate(bsp_config config) {
  static bsp_area areas[MAX_AREAS];

  if (config.max_rooms < 1) { return 1; }  // invalid max_rooms
  if (config.min_room_width + 2 > config.map_width || config.min_room_height + 2 > config.map_height) { return 1; }  // invalid room size

  areas[0] = (bsp_area) {
    .width = config.map_width,
    .height = config.map_height,
    .cut = CUT_NONE
  };

  int max_rooms = MIN(config.max_rooms, (MAX_AREAS + 1) / 2);
  int max_areas = 2*max_rooms - 1;

  int index = 0;
  int area_count = 1;

  while (index < area_count) {
    if (area_count + 2 > max_areas) { break; } // no free space in stack

    bsp_area new_areas[2];
    int new_areas_count = bsp_split(&areas[index], new_areas, &config);

    for (int i = 0; i < new_areas_count; i++) {
      areas[area_count + i] = new_areas[i];
    }
    area_count += new_areas_count;
    index++;
  }

  while (area_count --> 0) {
    bsp_dig(&areas[area_count], &config);
  }

  return 0;
}

static int bsp_split(bsp_area *area, bsp_area *new_areas, const bsp_config *config) {
  int vertical_allowed = area->width >= (config->min_room_width + 2) * 2;
  int horizontal_allowed = area->height >= (config->min_room_height + 2) * 2;

  if (vertical_allowed && horizontal_allowed) {
    float idealRatio = ((float) config->min_room_width + config->max_room_width) / ((float)config->min_room_height + config->max_room_height);
    float currentRatio = (float) area->width/area->height;
    if (currentRatio > idealRatio) {
      return bsp_split_vertical(area, new_areas, config);
    } else {
      return bsp_split_horizontal(area, new_areas, config);
    }
  } else if (vertical_allowed) {
    return bsp_split_vertical(area, new_areas,  config);
  } else if (horizontal_allowed) {
    return bsp_split_horizontal(area, new_areas, config);
  } else {
    return 0;
  }
}

static int bsp_split_vertical(bsp_area *area, bsp_area *new_areas, const bsp_config *config) {
  int margin = config->min_room_width + 2;
  int min_split = area->x + margin;
  int max_split = area->x + area->width - margin;
  int cut_position = random_in_range(min_split, max_split, config->random);
  area->cut = CUT_VERTICAL;
  area->cut_position = cut_position;
  new_areas[0] = (bsp_area) { .x = area->x, .y = area->y, .width = cut_position - area->x, .height = area->height};
  new_areas[1] = (bsp_area) { .x = cut_position, .y = area->y, .width = area->x + area->width - cut_position, .height = area->height};
  return 2;
}

static int bsp_split_horizontal(bsp_area *area, bsp_area *new_areas, const bsp_config *config) {
  int margin = config->min_room_height + 2;
  int min_split = area->y + margin;
  int max_split = area->y + area->height - margin;
  int cut_position = random_in_range(min_split, max_split, config->random);
  area->cut = CUT_HORIZONTAL;
  area->cut_position = cut_position;
  new_areas[0] = (bsp_area) { .x = area->x, .y = area->y, .width = area->width, .height = cut_position - area->y};
  new_areas[1] = (bsp_area) { .x = area->x, .y = cut_position, .width = area->width, .height = area->y + area->height - cut_position};
  return 2;
}

static void bsp_dig(const bsp_area *area, const bsp_config *config) {
  switch (area->cut) {
    case CUT_NONE: bsp_dig_room(area, config); return;
    case CUT_VERTICAL: bsp_dig_corridor_horizontal(area, config); return;
    case CUT_HORIZONTAL: bsp_dig_corridor_vertical(area, config); return;
  }
}

static void bsp_dig_room(const bsp_area *area, const bsp_config *config) {
  if (config->debug_area) { config->debug_area(area->x, area->y, area->width, area->height); }
  int max_width = MIN(area->width-2, config->max_room_width);
  int max_height = MIN(area->height-2, config->max_room_height);

  int width = random_in_range(config->min_room_width, max_width, config->random);
  int height = random_in_range(config->min_room_height, max_height, config->random);

  int cx = area->width/2;
  int cy = area->height/2;

  int min_x = MAX(1, cx - width + 1);
  int min_y = MAX(1, cy - height + 1);
  int max_x = MIN(cx, area->width - 1 - width);
  int max_y = MIN(cy, area->height - 1 - height);
  int offset_x = random_in_range(min_x, max_x, config->random);
  int offset_y = random_in_range(min_y, max_y, config->random);

  for (int i=0;i<width;i++) {
    for (int j=0;j<height;j++) {
      config->set_tile(area->x+offset_x+i, area->y+offset_y+j, BSP_TILE_ROOM);
    }
  }
}

static void bsp_dig_corridor_horizontal(const bsp_area *area, const bsp_config *config) {
  int cx = area->cut_position;
  int cy = area->y + area->height/2;
  bsp_dig_corridor_generic(cx, cy, 1, 0, config);
}

static void bsp_dig_corridor_vertical(const bsp_area *area, const bsp_config *config) {
  int cx = area->x + area->width/2;
  int cy = area->cut_position;
  bsp_dig_corridor_generic(cx, cy, 0, 1, config);
}

static void bsp_dig_corridor_generic(int cx, int cy, int sx, int sy, const bsp_config *config) {
  config->set_tile(cx, cy, BSP_TILE_CORRIDOR);

  int offset = 1;
  while (1) {
    int x = cx + offset*sx;
    int y = cy + offset*sy;
    if (config->get_tile(x, y) != BSP_TILE_WALL) { break; }
    config->set_tile(x, y, BSP_TILE_CORRIDOR);
    offset++;
  }

  offset = 1;
  while (1) {
    int x = cx - offset*sx;
    int y = cy - offset*sy;
    if (config->get_tile(x, y) != BSP_TILE_WALL) { break; }
    config->set_tile(x, y, BSP_TILE_CORRIDOR);
    offset++;
  }
}
