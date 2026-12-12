# crestron-chd v2.0.1

**Independent Crestron CH5 Contract (Non- Official) & CrComLib Runtime Toolkit**

Automated SIMPL Windows `.chd` extender generation, Crestron Construct `.cse2j` contract generation, and universal CH5 runtime bindings.

> **Disclaimer:** This is an independent, non-official community-developed project.

---

## What's new

This package tracks stable Crestron CrComLib releases. The current development build uses CrComLib 2.21.0. Existing projects can keep using compatible versions from 2.20.0 up to, but excluding, 3.0.0.

The package follows its own version numbering. Processor firmware updates do not change the npm dependency.

## Features

- **Automated SIMPL Extenders:** Generate `.chd` files with organized SIMPL Windows folder hierarchies.
- **Construct Contracts:** Generate matching `.cse2j` schemas.
- **Universal Runtime:** Automatically bind HTML controls using CrComLib.
- **Bidirectional Feedback:** Support digital, analog, and serial communication.
- **Press & Hold:** Automatic digital press and release handling.
- **Toggle Controls:** Support maintained digital toggle operation.
- **Analog Scaling:** Support raw 16-bit values, percentage conversion, and engineering units.
- **Dynamic Binding:** Automatically detect newly added HTML controls.
- **Contract Validation:** Detect duplicate IDs, duplicate signals, and invalid configurations.
- **Diagnostics:** Debug logging and connection monitoring.
- **CLI Automation:** Validation, watch mode, JSON reports, and signal documentation.

---

## 1. Installation

Install the package:

```bash
npm install crestron-chd-contract
```

Install Crestron Component Library:

```bash
npm install @crestron/ch5-crcomlib@^2.20.0
```

## 2. Runtime Initialization

Import the runtime once in your application's main JavaScript entry point:

```javascript
import 'crestron-chd-contract';
```

Or configure runtime diagnostics:

```javascript
import {
  initUniversalBinder,
  configure
} from 'crestron-chd-contract';

configure({
  debug: true
});

initUniversalBinder();
```

The runtime automatically initializes when the document is ready.

**Important:** Do not initialize the runtime multiple times from different application modules.

---

# 3. HTML Attributes Reference

The package uses declarative HTML attributes to generate contracts and establish communication between HTML controls and Crestron processors.

## 3.1 Quick Attribute Reference

| Category | Attribute | Purpose |
|---|---|---|
| Structure | `data-contract-name` | Contract/component name |
| Structure | `data-contract-id` | Smart Object ID |
| Structure | `data-folder-name` | SIMPL folder name |
| Digital | `data-digital-out` | Send digital command |
| Digital | `data-digital-in` | Receive digital feedback |
| Analog | `data-analog-out` | Send analog value |
| Analog | `data-analog-in` | Receive analog feedback |
| Serial | `data-serial-out` | Send serial/string command |
| Serial | `data-serial-in` | Receive serial/string feedback |
| Runtime | `data-mode` | Momentary or toggle operation |
| Runtime | `data-debounce` | Command rate control |
| Analog | `data-analog-min` | Minimum Crestron analog value |
| Analog | `data-analog-max` | Maximum Crestron analog value |
| Display | `data-display-scale` | Raw, percentage, or engineering display |
| Display | `data-display-for` | Connect feedback to a text display |
| Display | `data-display-min` | Engineering display minimum |
| Display | `data-display-max` | Engineering display maximum |
| Display | `data-display-decimals` | Decimal precision |
| Display | `data-display-unit` | Display unit suffix |

## 3.2 Structure & Identity Attributes

| Attribute | Required | Description |
|---|---|---|
| `data-contract-name` | Yes | Defines the contract/component name |
| `data-contract-id` | Yes | Defines the numeric Smart Object ID |
| `data-folder-name` | No | Defines the SIMPL Windows folder; supports inheritance |

Example:

```html
<div data-folder-name="Ground Level">

  <section
    data-contract-name="Bedroom"
    data-contract-id="1">

    <!-- Controls -->

  </section>

</div>
```

## 3.3 Digital Signal Attributes

| Attribute | Direction | Description |
|---|---|---|
| `data-digital-out` | UI → Processor | Publishes digital commands |
| `data-digital-in` | Processor → UI | Receives digital feedback |

Example:

```html
<button
  data-digital-out="Light_Power"
  data-digital-in="Light_Power_fb">
  Light
</button>
```

### Digital Operating Modes

| Attribute | Behaviour |
|---|---|
| Not specified | Momentary |
| `data-mode="momentary"` | HIGH while pressed, LOW on release |
| `data-mode="toggle"` | Alternates between ON and OFF |

Example:

```html
<button
  data-digital-out="Volume_Up">
  Volume Up
</button>
```

The default mode supports Press & Hold.

Toggle example:

```html
<button
  data-digital-out="Light_Power"
  data-digital-in="Light_Power_fb"
  data-mode="toggle">
  Light
</button>
```

## 3.4 Analog Signal Attributes

| Attribute | Direction | Description |
|---|---|---|
| `data-analog-out` | UI → Processor | Publishes analog values |
| `data-analog-in` | Processor → UI | Receives analog feedback |

Example:

```html
<input
  type="range"
  min="0"
  max="65535"
  data-analog-out="MasterVolume"
  data-analog-in="MasterVolume_fb">
```

### Analog Scaling

| Attribute | Description |
|---|---|
| `data-analog-min` | Minimum raw Crestron value |
| `data-analog-max` | Maximum raw Crestron value |
| `data-display-scale="raw"` | Displays the raw analog value |
| `data-display-scale="percentage"` | Displays 0–100% |
| `data-display-scale="engineering"` | Displays a converted engineering value |

### 16-bit Raw Value Display

```html
<input
  type="range"
  min="0"
  max="65535"
  data-analog-out="MasterVolume"
  data-analog-in="MasterVolume_fb"
  data-display-scale="raw">

<output data-display-for="MasterVolume_fb">
  0
</output>
```

### Percentage Display

```html
<input
  type="range"
  min="0"
  max="65535"
  data-analog-out="MasterVolume"
  data-analog-in="MasterVolume_fb"
  data-display-scale="percentage">

<output data-display-for="MasterVolume_fb">
  0%
</output>
```

### Engineering Value Display

```html
<input
  type="range"
  min="0"
  max="65535"
  data-analog-out="Temperature"
  data-analog-in="Temperature_fb"
  data-display-scale="engineering"
  data-display-min="0"
  data-display-max="100"
  data-display-decimals="1"
  data-display-unit="°C">

<output data-display-for="Temperature_fb">
  0.0°C
</output>
```

**Important:** Analog text displays are updated using actual processor feedback, not simply the requested slider value.

The `data-display-for` value must match the corresponding `data-analog-in` signal name exactly.

## 3.5 Serial Signal Attributes

| Attribute | Direction | Description |
|---|---|---|
| `data-serial-out` | UI → Processor | Publishes serial/string commands |
| `data-serial-in` | Processor → UI | Receives serial/string feedback |

Example:

```html
<input
  type="text"
  data-serial-out="SourceCommand"
  data-serial-in="SourceStatus_fb">
```

## 3.6 Runtime Configuration Attributes

| Attribute | Values | Default |
|---|---|---|
| `data-mode` | `momentary`, `toggle` | `momentary` |
| `data-debounce` | Milliseconds | Disabled |
| `data-display-scale` | `raw`, `percentage`, `engineering` | `raw` |
| `data-analog-min` | Numeric value | 0 |
| `data-analog-max` | Numeric value | 65535 |
| `data-display-min` | Numeric value | Depends on display configuration |
| `data-display-max` | Numeric value | Depends on display configuration |
| `data-display-decimals` | Decimal places | 0 |
| `data-display-unit` | Text | Empty |
| `data-display-for` | Signal name | Not applicable |

## 3.7 Standard HTML Attributes

The following standard HTML attributes can be used with supported controls:

| Attribute | Description |
|---|---|
| `type` | HTML control type |
| `min` | Minimum input value |
| `max` | Maximum input value |
| `step` | Input increment |
| `value` | Initial HTML value |
| `disabled` | Disables interaction |
| `id` | HTML element identifier |
| `class` | CSS styling class |

---

# 4. Signal Direction & CrComLib Types

| Signal Type | UI → Processor | Processor → UI | CrComLib Type |
|---|---|---|---|
| Digital | `data-digital-out` | `data-digital-in` | `b` |
| Analog | `data-analog-out` | `data-analog-in` | `n` |
| Serial | `data-serial-out` | `data-serial-in` | `s` |

- `out` means HTML UI to Crestron processor.
- `in` means Crestron processor to HTML UI.

---

# 5. CLI Commands

Generate contracts:

```bash
npx crestron-chd ./index.html -o ./output -n "Room 1"
```

### Available Options

| Option | Description |
|---|---|
| `--validate` | Validate HTML without generating contract files |
| `--json` | Generate a JSON contract report |
| `--docs` | Generate a signal mapping document |
| `--watch` | Monitor HTML changes and regenerate |
| `--clean` | Remove previous generated contract output |
| `--verbose` | Display detailed generation information |

### Examples

Validate:

```bash
npx crestron-chd ./index.html --validate
```

Generate contracts with documentation:

```bash
npx crestron-chd ./index.html -o ./output -n "Room 1" --docs --json
```

Watch for changes:

```bash
npx crestron-chd ./index.html -o ./output -n "Room 1" --watch
```

### Generated Output

```text
output/
├── SIGNAL-MAP.md
├── contract-report.json
└── contract/
    └── programming/
        ├── SIMPL/
        │   └── Room 1.chd
        └── Contract/
            └── Room 1.cse2j
```

---

# 6. Runtime Diagnostics & Connection Monitoring

Configure runtime diagnostics:

```javascript
import {
  configure,
  diagnostics
} from 'crestron-chd-contract';

configure({
  debug: true,
  heartbeatSignal: 'System.Heartbeat_fb',
  timeoutMs: 5000,
  pollMs: 1000,

  onConnectionChange: online => {
    console.log('Controller heartbeat:', online);
  }
});

console.log(diagnostics());
```

Listen for connection changes:

```javascript
window.addEventListener(
  'chd:connection',
  event => {
    console.log(
      'Heartbeat status:',
      event.detail.online
    );
  }
);
```

Heartbeat monitoring requires a real, periodically refreshed feedback signal supplied by your SIMPL program.

It is not a generic network-ping detector.

The runtime also emits `chd:feedback` CustomEvents on elements when subscribed feedback arrives.

---

# 7. Build, Archive & Deploy Workflow

The package generates contracts. CH5 production builds, archiving, and touch screen deployment use the appropriate Crestron development tools.

## Step 1: Generate Contracts

```bash
npx crestron-chd ./index.html -o ./output -n "Room 1"
```

## Step 2: Build the CH5 Project

```bash
npm run build
```

This generates the production application in the `dist` directory.

## Step 3: Archive the CH5 Project

```bash
ch5-cli archive -p "Room 1" -d dist -c "./output/contract/programming/Contract/Room 1.cse2j" -o tsw
```

This packages the production UI and Construct contract into a `.tsw` archive.

## Step 4: Automate the Complete Workflow

Add the following scripts to your `package.json`:

```json
{
  "scripts": {
    "generate:contract": "crestron-chd ./index.html -o ./output -n \"Room 1\"",
    "build": "parcel build index.html --public-url .",
    "build:archive": "ch5-cli archive -p \"Room 1\" -d dist -c \"./output/contract/programming/Contract/Room 1.cse2j\" -o tsw",
    "deploy": "npm run generate:contract && npm run build && npm run build:archive"
  }
}
```

Run the complete workflow:

```bash
npm run deploy
```

## Step 5: Deploy to the Touch Screen

After successful archiving:

1. Locate the generated `.tsw` file.
2. Upload it using the supported Crestron deployment workflow.
3. Verify that the UI loads correctly.
4. Test digital, analog, and serial communication.
5. Verify feedback synchronization with the processor.

**Note:** The `deploy` script automates contract generation, production building, and archiving. It does not automatically upload the archive to the touch screen.

---

# 8. Important Implementation Notes

- Digital output defaults to momentary operation.
- Use `data-mode="toggle"` only when the SIMPL logic expects a maintained/toggle command.
- `data-debounce` controls command frequency; it does not replace safety interlocks in SIMPL.
- Analog values must use the intended UI and Crestron scaling ranges.
- Feedback signals must be explicitly declared using the appropriate `data-*-in` attributes.
- Duplicate control join IDs are validated globally because each contract maps to a Smart Object ID.
- Use `--validate` and inspect the generated signal map before production.
- Runtime-only attributes configure browser behaviour; they do not automatically create contract signals.

---

# 9. Testing

Run the package tests:

```bash
npm test
```

Validate a project:

```bash
npx crestron-chd ./index.html --validate
```

Always verify generated contracts using the appropriate Crestron development tools before deploying to production.

---

# 10. License

MIT License.

---

# Disclaimer

`crestron-chd` is an independent, community-developed software package.

