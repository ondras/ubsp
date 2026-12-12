.PHONY: run clean

demo: main.c ../src/bsp.c ../src/bsp.h
	$(CC) $(CPPFLAGS) $(CFLAGS) -std=c99 -Wall -Wextra -Wpedantic -I../src main.c ../src/bsp.c $(LDFLAGS) $(LDLIBS) -o $@

run: demo
	./demo

clean:
	$(RM) demo
