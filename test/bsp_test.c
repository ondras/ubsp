#include "bsp.h"

#undef NDEBUG /* Keep the test assertions active in release builds. */
#include <assert.h>
#include <stdio.h>
#include <string.h>

enum { MAP_WIDTH = 40, MAP_HEIGHT = 30 };
static bsp_tile tiles[MAP_HEIGHT][MAP_WIDTH];
static int map_width, map_height, rooms;
static float roll;

static void check_position(int x, int y) {
	assert(x >= 0 && x < map_width);
	assert(y >= 0 && y < map_height);
}

static bsp_tile get_tile(int x, int y) {
	check_position(x, y);
	return tiles[y][x];
}

static void set_tile(int x, int y, bsp_tile tile) {
	check_position(x, y);
	tiles[y][x] = tile;
}

static float fixed_random(void) { return roll; }

static void count_room(int x, int y, int width, int height) {
	check_position(x, y);
	check_position(x + width - 1, y + height - 1);
	rooms++;
}

static bsp_config create_map(int width, int height) {
	assert(width > 0 && width <= MAP_WIDTH && height > 0 && height <= MAP_HEIGHT);
	map_width = width;
	map_height = height;
	roll = 0.5f;
	rooms = 0;
	for (int y = 0; y < height; y++) {
		for (int x = 0; x < width; x++) { tiles[y][x] = BSP_TILE_WALL; }
	}
	return (bsp_config){
		.map_width = width, .map_height = height, .max_rooms = 8,
		.min_room_width = 2, .max_room_width = 2,
		.min_room_height = 1, .max_room_height = 1,
		.random = fixed_random, .get_tile = get_tile, .set_tile = set_tile,
	};
}

static void check_layout(int width, int height, const char *rows[]) {
	bsp_config config = create_map(width, height);
	assert(bsp_generate(&config) == 0);
	const char symbols[] = { [BSP_TILE_WALL] = '#', [BSP_TILE_ROOM] = '.', [BSP_TILE_CORRIDOR] = '+' };
	for (int y = 0; y < height; y++) {
		assert(strlen(rows[y]) == (size_t)width);
		for (int x = 0; x < width; x++) {
			bsp_tile tile = get_tile(x, y);
			assert((size_t)tile < sizeof(symbols));
			assert(symbols[tile] == rows[y][x]);
		}
	}
}

static void check_room_size(float value, int width, int height) {
	bsp_config config = create_map(12, 10);
	config.max_rooms = 1;
	config.max_room_width = 5;
	config.max_room_height = 3;
	roll = value;
	assert(bsp_generate(&config) == 0);
	int room_rows = 0;
	for (int y = 0; y < map_height; y++) {
		int room_tiles = 0;
		for (int x = 0; x < map_width; x++) {
			bsp_tile tile = get_tile(x, y);
			assert(tile == BSP_TILE_ROOM || tile == BSP_TILE_WALL);
			if (tile == BSP_TILE_ROOM) { room_tiles++; }
		}
		if (room_tiles > 0) {
			assert(room_tiles == width);
			room_rows++;
		}
	}
	assert(room_rows == height);
}

/* Mark visited floor as wall; the map is only used for this test. */
static int visit_floor(int x, int y) {
	if (get_tile(x, y) == BSP_TILE_WALL) { return 0; }
	assert(x > 0 && x < map_width - 1 && y > 0 && y < map_height - 1);
	set_tile(x, y, BSP_TILE_WALL);
	int count = 1;
	count += visit_floor(x - 1, y);
	count += visit_floor(x + 1, y);
	count += visit_floor(x, y - 1);
	count += visit_floor(x, y + 1);
	return count;
}

static void check_nested_cuts(void) {
	bsp_config config = create_map(40, 30);
	config.max_rooms = 7;
	config.debug_area = count_room;
	assert(bsp_generate(&config) == 0);
	assert(rooms == config.max_rooms);
	int room_tiles = 0, floor_tiles = 0;
	int start_x = 0, start_y = 0;
	for (int y = 0; y < map_height; y++) {
		for (int x = 0; x < map_width; x++) {
			bsp_tile tile = get_tile(x, y);
			if (tile != BSP_TILE_WALL) { floor_tiles++; }
			if (tile == BSP_TILE_ROOM) {
				room_tiles++;
				start_x = x;
				start_y = y;
			}
		}
	}
	assert(room_tiles == rooms * 2);
	assert(visit_floor(start_x, start_y) == floor_tiles);
}

int main(void) {
	bsp_config config = create_map(3, 10);
	assert(bsp_generate(&config) != 0);
	config = create_map(10, 2);
	assert(bsp_generate(&config) != 0);
	check_layout(4, 3, (const char *[]){ "####", "#..#", "####" });
	check_layout(8, 3, (const char *[]){ "########", "#..++..#", "########" });
	check_layout(4, 6, (const char *[]){ "####", "#..#", "##+#", "##+#", "#..#", "####" });
	check_room_size(0.0f, 2, 1);
	check_room_size(0.999f, 5, 3);
	check_nested_cuts();
	puts("BSP C tests passed");
	return 0;
}
