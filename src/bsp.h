#ifndef BSP_H

#define BSP_H

#ifndef BSP_MAX_ROOMS
#define BSP_MAX_ROOMS 32
#endif

typedef enum {
	BSP_TILE_WALL,
	BSP_TILE_ROOM,
	BSP_TILE_CORRIDOR
} bsp_tile;

typedef struct {
  int max_rooms;
  int map_width;
  int map_height;
  int min_room_width;
  int max_room_width;
  int min_room_height;
  int max_room_height;
  float (*random)(void);
  void (*set_tile)(int x, int y, bsp_tile tile);
  bsp_tile (*get_tile)(int x, int y);
  void (*debug_area)(int x, int y, int width, int height); // NULL disables debug output
} bsp_config;

int bsp_generate(const bsp_config *config);

#endif
