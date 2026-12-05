# Desktop

Go app for macOS. Keep it minimal: receive commands, execute them. No gesture logic here.

## Structure

- `cmd/airmouse/` – entry point.
- `internal/server/` – network (UDP).
- `internal/system/` – input interface; `robotgo/` is its implementation.

## Commands

```bash
make run
make build
make test
make tidy
```

Run `make test` before declaring a task done.
