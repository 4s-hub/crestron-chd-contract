# Changelog

## 2.0.1

- Updated the development dependency to CrComLib 2.21.0 and retained the existing peer range.
- Added daily GitHub release checks, CLI support for symlinked npm commands, smoke tests and version reporting from package.json.
- Pointed source checkout scripts at the included example.

## 2.0.0

- Split parser, validation, generator, runtime, and CLI into separate modules.
- Added duplicate contract ID, invalid ID/name, and signal validation.
- Unified inherited folder resolution between HTML parsing and runtime path construction.
- Changed schema state mappings to be generated from explicit `data-*-in` feedback cues only; events remain generated from `data-*-out` cues.
- Added digital toggle mode and configurable command debounce.
- Added analog UI-range to raw-range mapping and raw, percentage, and engineering feedback displays.
- Added `data-display-for` feedback text binding.
- Added heartbeat-based connection monitoring and runtime diagnostics.
- Added dynamic element binding through MutationObserver.
- Added CLI validation, watch, JSON report, signal-map documentation, clean, and verbose options.
- Kept the original six signal attributes and output folder conventions.
