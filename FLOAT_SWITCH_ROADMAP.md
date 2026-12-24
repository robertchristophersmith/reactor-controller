# Float Switch & Volumetric Pump Implementation Roadmap

This roadmap captures the hardware wiring, firmware updates, supervisory state machine, and frontend GUI design for replacing the HX711 Load Cell with the **ProSense `FLS-VM-400`** 316SS high-temperature float switch and calibrated volumetric feedstock pump control.

---

## 1. System Overview & Goals

1. **Retire the HX711 Load Cell:** Remove mass-based volume inference and weight-band `Auto` pump control.
2. **Volumetric Feedstock Pump Control (`mL/min` & `mL/hr`):** Calibrate the peristaltic feedstock pump (`mL/rev`) so the operator can view and adjust addition rate directly in **`mL/min`** or **`mL/hr`** to match collection reservoir reaction rates over 2–3 day runs.
3. **Fail-Safe High-Fluid Cutoff & Staged Countdown Logic:** Use the **ProSense `FLS-VM-400`** in its factory **Normally Closed (NC — Dry)** orientation (`CLOSED` = safe level, `OPEN` = high fluid or broken wire) to protect against overfilling without nuisance alarms.

---

## 2. Mechanical & Electrical Hardware Reference

### 2.1 Sensor & Mechanical Mounting
* **Switch:** ProSense `FLS-VM-400` (316SS stem & float, `1.63"` insertion, `1.13"` float OD, `0.70` float SG, `-40 to +200 °C / +392 °F`, `1/8" MNPT`, 24-inch 22 AWG Teflon leads).
* **Orientation:** Factory **Normally Closed (Dry)** — **do not flip the float**.
  * *Normal / Safe Level (Float resting at bottom clip):* Contacts **CLOSED**.
  * *High Level / Wire Break (Float lifted by liquid):* Contacts **OPEN**.
* **Mounting Assembly:**
  * `1/8" MNPT` switch threads into a `1/8" FNPT` to `8 mm OD` stainless compression adapter attached to an `8 mm OD` stainless steel tube exiting the top of the reactor.
  * Seal `1/8" NPT` threads with **pure virgin PTFE tape** (rated to 260 °C) to prevent hot reactor vapors from venting up the bore of the 8 mm tube.
  * Pre-twist or rotate the tube assembly during tightening so the 22 AWG leads are not twisted inside the switch potting.
  * Apply high-temp RTV silicone or a PTFE grommet/sleeve where the leads exit the top of the 8 mm tube outside the reactor as a secondary vapor seal and chafe guard.

### 2.2 Noise-Immune Conditioning Circuit at Sensor Arduino Mega
* **Assigned Pin:** Sensor Arduino Mega **Digital Pin 2** (reclaimed from `PIN_HX711_SCK`) and **`GND`**.
* *(Note: Although the stepper driver/pump sits in a separate enclosure, the external pull-up + filter capacitor provides ~2.3 mA of contact wetting current for long-term reed reliability and filters switching noise from the three PWM heater SSRs on Mega Pins 6, 8, and 9.)*

#### Bill of Materials (Passive Conditioning Network)
| Qty | Component | Target Spec | Example Mouser Part # | Example Amazon Search |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Pull-Up Resistor (`R1`) | `2.2 kΩ`, `1/4 W`, 1% or 5% Through-Hole | Yageo `MFR-25FTE52-2K2` (`603-MFR-25FTE52-2K2`) | `EDGELEC 2.2K Ohm Resistor 1/4w` |
| 1 | Filter Capacitor (`C1`) | `0.1 µF` (`100 nF`, code `104`), `50 V`, X7R Radial Ceramic | KEMET `C320C104K5R5TA` (`80-C320C104K5R`) | `0.1uF 50V 104 Ceramic Capacitor radial` |
| 1 set | *(Optional)* Splicing Blocks | WAGO 221 Lever-Nuts (24–12 AWG) | `221-413` (3-port) & `221-415` (5-port) | `WAGO 221 Lever Nut Assortment` |

*(All three components—`R1`, `C1`, and the `FLS-VM-400` leads—are **non-polarized** and can be oriented either way.)*

#### Schematic
```text
Arduino Mega +5V o--------[ R1: 2.2 kΩ ]--------+----> Arduino Mega Pin 2 (Digital Input)
                                                |
                                                +----> C1 (0.1 µF) leg 1
                                                |
                                                +----> Float Switch Wire 1
                                                
Arduino Mega GND o------------------------------+----> C1 (0.1 µF) leg 2
                                                |
                                                +----> Float Switch Wire 2
```

#### Expected Multimeter Check (at Mega Pin 2 to GND)
* **Float DOWN (Safe / Normal):** `0.0 V DC` (`LOW`)
* **Float UP (High Fluid) or Unplugged:** `+5.0 V DC` (`HIGH`)

---

## 3. High-Fluid Warning, Alarm & Pump Interlock State Machine

> **Design Note — Keep Heaters Active During High Fluid:**  
> Unlike thermal runaway faults (`ERR_TEMP_HIGH_*` / `ERR_FIRMWARE_SAFETY`) which drop the reactor to `STANDBY` and shut off heaters, a **High Fluid** event must **only cut off the feedstock pump** while allowing the reactor heaters to stay in `WORKING` mode so the excess fluid continues reacting/boiling down. Therefore, float switch state will be reported in the `sensors` telemetry payload (`level_high: bool`) rather than via `comms.sendError()`.

### 3.1 State Definitions & Timers

```mermaid
stateDiagram-v2
    [*] --> NORMAL
    NORMAL --> HIGH_FLUID_WARNING : Float OPEN (>= 3s splash debounce)\n[Cut off pump, start 5:00 timer]
    HIGH_FLUID_WARNING --> RECOVERY_COOLDOWN : Float CLOSED (>= 3s debounce) before 0:00\n[No alarm raised, start 10:00 timer]
    HIGH_FLUID_WARNING --> HIGH_FLUID_ALARM : 5:00 countdown reaches 0:00 & still OPEN\n[Trigger Buzzer + Alarm Banner, pump stays off]
    HIGH_FLUID_ALARM --> RECOVERY_COOLDOWN : Float CLOSED (>= 3s debounce)\n[Clear alarm, start 10:00 timer]
    RECOVERY_COOLDOWN --> HIGH_FLUID_WARNING : Float re-opens during 10:00 wait\n[Cancel 10:00 timer, restart 5:00 timer]
    RECOVERY_COOLDOWN --> NORMAL : 10:00 countdown reaches 0:00\n[Auto-resume pump at prior rate if armed]
```

| Fluid Level State | Float Switch Physical State | Feedstock Pump Action | Audible / System Alarm | Active Countdown Displayed in GUI |
| :--- | :--- | :--- | :--- | :--- |
| **`NORMAL`** | `CLOSED` (`LOW` at Pin 2) | Normal operation allowed | None | None |
| **`HIGH_FLUID_WARNING`** | `OPEN` (`HIGH` at Pin 2, debounced 3 s) | **Immediately cut off (paused)**; saves prior run state & flow rate | **None** *(Warning visual only)* | **5:00 → 0:00** (`300 s` countdown to alarm) |
| **`HIGH_FLUID_ALARM`** | Still `OPEN` after 5:00 warning expires | **Remains cut off (locked out)** | **`ERR_HIGH_FLUID_LEVEL` active** (Pi GPIO 26 Buzzer + WebBuzzer + Alarm Modal) | Elapsed time in alarm / awaiting level drop |
| **`RECOVERY_COOLDOWN`** | `CLOSED` (`LOW` at Pin 2, debounced 3 s) after Warning or Alarm | **Remains paused** until 10:00 expires | Cleared | **10:00 → 0:00** (`600 s` countdown to pump resume) |

### 3.2 Edge-Case Rules
1. **Splash Debounce (`3 seconds`):** Require 3 consecutive seconds of `OPEN` before entering `HIGH_FLUID_WARNING`, and 3 consecutive seconds of `CLOSED` before transitioning to `RECOVERY_COOLDOWN`, preventing boiling surface splashes from resetting timers.
2. **Pump Auto-Resume Behavior:**
   * When entering `HIGH_FLUID_WARNING`, if the pump was `RUNNING`, save `resume_armed = True` along with the target speed/flow rate and direction, and immediately send `<STOP>` to `motor_controller`.
   * If the operator manually clicks **STOP** on the Pump Card while in Warning, Alarm, or Cooldown, set `resume_armed = False` so the pump does not unexpectedly start when the 10-minute cooldown finishes.
   * Manual **START** requests from the UI are blocked (or queued as `resume_armed = True`) while in `HIGH_FLUID_WARNING`, `HIGH_FLUID_ALARM`, or `RECOVERY_COOLDOWN`.
3. **Reactor State Gate:** Countdowns and pump interlocks evaluate whenever the pump is running or the reactor is in `WORKING` (`state == 2`) / `WARMUP` (`state == 1`). Transitioning the reactor to `STANDBY` (`state == 0`) stops the pump and resets pending recovery auto-resume.

---

## 4. Planned Codebase Changes (When Ready to Implement)

### Phase 1: Sensor Arduino Mega Firmware (`firmware/`)
* **[`firmware/include/config.h`](file:///c:/PROJECTS/reactor-controller/firmware/include/config.h):**
  * Replace `PIN_HX711_SCK` / `PIN_HX711_DT` with `#define PIN_FLOAT_SWITCH 2` and `#define FLOAT_DEBOUNCE_MS 3000`.
* **[`firmware/include/SensorManager.h`](file:///c:/PROJECTS/reactor-controller/firmware/include/SensorManager.h) & [`firmware/src/SensorManager.cpp`](file:///c:/PROJECTS/reactor-controller/firmware/src/SensorManager.cpp):**
  * Remove `HX711` instance, EEPROM tare/scale routines, and blocking HX711 reads.
  * Configure `pinMode(PIN_FLOAT_SWITCH, INPUT_PULLUP)` (works seamlessly alongside the external `2.2 kΩ` pull-up).
  * Sample `digitalRead(PIN_FLOAT_SWITCH)` at 10 Hz (`100 ms`) in `SensorManager::update()` and maintain both raw (`floatSwitchOpenRaw`) and debounced (`highFluidActive`) booleans.
* **[`firmware/src/SerialComms.cpp`](file:///c:/PROJECTS/reactor-controller/firmware/src/SerialComms.cpp):**
  * Emit `"high_level": 0 | 1` (and raw state if helpful for diagnostics) inside the `"sensors"` JSON object.
  * Remove deprecated `TARE_LOADCELL` and `CALIBRATE_LOADCELL` serial commands.

### Phase 2: Raspberry Pi Supervisory Backend (`supervisory/`)
* **[`supervisory/app/orchestrator.py`](file:///c:/PROJECTS/reactor-controller/supervisory/app/orchestrator.py):**
  * Remove `weight_history`, `auto_mode_loop`, and `send_tare` / `send_calibrate`.
  * Add the 4-state fluid level manager (`NORMAL`, `HIGH_FLUID_WARNING`, `HIGH_FLUID_ALARM`, `RECOVERY_COOLDOWN`) with monotonic timestamps (`warning_ends_at`, `cooldown_ends_at`, `resume_armed`).
  * Add persisted pump volumetric calibration config (`ml_per_rev`, flow display unit preference `mL/min` vs `mL/hr`) in config JSON / `RunsMetadata`.
  * Broadcast a `"fluid_level"` block in the 1 Hz WebSocket telemetry payload:
    ```json
    "fluid_level": {
      "state": "NORMAL | HIGH_FLUID_WARNING | HIGH_FLUID_ALARM | RECOVERY_COOLDOWN",
      "switch_open": false,
      "countdown_sec": 0,
      "total_duration_sec": 0,
      "pump_interlocked": false,
      "resume_armed": false
    }
    ```
  * Inject `ERR_HIGH_FLUID_LEVEL` into `active_alarms` **only** when `state == "HIGH_FLUID_ALARM"` (after the 5-minute warning timer expires without clearing).
* **[`supervisory/app/main.py`](file:///c:/PROJECTS/reactor-controller/supervisory/app/main.py) & [`supervisory/app/database.py`](file:///c:/PROJECTS/reactor-controller/supervisory/app/database.py):**
  * Add endpoint `POST /api/control/pump/calibration` to save measured `ml_per_rev` (or `mL` delivered at test RPM over $N$ seconds).
  * Update CSV export / logging schema as needed so high-level events and flow rates are logged cleanly.
* **[`emulators/sensor_emulator.py`](file:///c:/PROJECTS/reactor-controller/emulators/sensor_emulator.py) & `supervisory/tests/`:**
  * Add a toggleable high-level switch simulation flag in the emulator and unit tests covering:
    1. Trip → 5-minute warning + immediate pump cutoff (no alarm yet).
    2. Clear before 5 minutes → 10-minute recovery cooldown → auto pump resume.
    3. Stay tripped past 5 minutes → `ERR_HIGH_FLUID_LEVEL` alarm + buzzer → eventual clear → 10-minute recovery cooldown → auto pump resume.

### Phase 3: React Frontend GUI (`supervisory/frontend/app.jsx`)
* **Top-Level Visual Banner / Countdown Bar:**
  * **Amber Warning Banner (`HIGH_FLUID_WARNING`):** *"HIGH FLUID WARNING — Feedstock Pump Paused. Alarm in `04:32`"* with progress bar.
  * **Red Alarm Banner (`HIGH_FLUID_ALARM`):** *"HIGH FLUID LEVEL ALARM — Feedstock Pump Cut Off"* integrated with existing alarm silence/acknowledge controls.
  * **Cyan Cooldown Banner (`RECOVERY_COOLDOWN`):** *"LEVEL CLEARED — Pump Cooldown: Resuming in `09:45`"* (with a button to cancel auto-resume if desired).
* **Replace `LoadCellCard` with `FluidLevelCard`:**
  * Shows real-time status badge (`SAFE / NORMAL`, `WARNING`, `ALARM`, `COOLDOWN`), live `MM:SS` countdown ring/bar, and switch continuity status.
* **Upgrade `PumpCard` for Volumetric Flow (`mL/min` & `mL/hr`):**
  * Remove legacy weight-based `Auto (Min Kg / Max Kg)` tab.
  * Display and allow setting flow rate directly in **`mL/min`** or **`mL/hr`** (computed via `RPM × ml_per_rev`), alongside actual RPM readout and a quick **Calibrate (`mL/rev`)** modal.
  * Show an explicit **`INTERLOCKED — PAUSED`** overlay/badge on the `START` button whenever `pump_interlocked` is active so the operator always sees why the pump is stopped.
* Rebuild static bundle via `node scripts/build_frontend.mjs`.
