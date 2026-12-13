# μBSP: a very small JS/TS + C implementation of BSP

## Contents

- [TS implementation](src/bsp.ts), [tests](test/bsp_test.ts), [demo](demo-web/)
- [C implementation](src/bsp.c), [tests](test/bsp_test.c), [demo](demo-c/)

## Features & Limitations

- Data type agnostic: provide your own callbacks for *digging* rooms and corridors
- RNG-independent: provide your own [0,1)-returning RNG
- Configurable parameters: min/max room size, map size, upper room limit
- A leaf split area contains a room; the area's center point is always inside the room
- C version does not use heap allocation and supports up to 32 rooms; this can be increased with `-D BSP_MAX_ROOMS=<n>` compile-time flag
- C version is not reentrant
- Library code is hand-written, demos & tests are LLM-generated

## Screenshots

![](screenshots/ubsp-1.png)
![](screenshots/ubsp-2.png)
![](screenshots/ubsp-3.png)
