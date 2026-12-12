.PHONY: test test-c test-ts clean

test: test-c test-ts

test-c: bsp_test
	./bsp_test

bsp_test: bsp_test.c ../src/bsp.c ../src/bsp.h
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -Wpedantic -I../src bsp_test.c ../src/bsp.c $(LDFLAGS) $(LDLIBS) -o $@

test-ts:
	deno test

clean:
	$(RM) bsp_test
