#include "bsp.h"

#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { MAP_WIDTH = 60, MAP_HEIGHT = 25 };
static bsp_tile map[MAP_HEIGHT][MAP_WIDTH]; /* Zero-initialized to BSP_TILE_WALL. */

static bsp_tile get_tile(int x, int y) { return map[y][x]; }
static void set_tile(int x, int y, bsp_tile tile) { map[y][x] = tile; }
static float random_fraction(void) { return (rand() % 32768) / 32768.0f; }

int main(void) {
	const bsp_config config = {
		.map_width = MAP_WIDTH, .map_height = MAP_HEIGHT, .max_rooms = 10,
		.min_room_width = 5, .max_room_width = 12,
		.min_room_height = 3, .max_room_height = 8,
		.get_tile = get_tile, .set_tile = set_tile, .random = random_fraction,
	};
	srand((unsigned)time(NULL));
	if (bsp_generate(&config) != 0) {
		fputs("Map generation failed.\n", stderr);
		return EXIT_FAILURE;
	}

	const char symbols[] = { [BSP_TILE_WALL] = '#', [BSP_TILE_ROOM] = '.', [BSP_TILE_CORRIDOR] = '+' };
	for (int y = 0; y < MAP_HEIGHT; y++) {
		for (int x = 0; x < MAP_WIDTH; x++) { putchar(symbols[map[y][x]]); }
		putchar('\n');
	}
	return EXIT_SUCCESS;
}
