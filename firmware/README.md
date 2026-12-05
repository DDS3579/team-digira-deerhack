# Alaichi ESP32-S3 MicroPython firmware

Edge firmware for the Alaichi cardamom-drying bench prototype: sensor
acquisition, local LED/buzzer alerts that work without Wi-Fi, and contract
JSON delivery to the dashboard API.

**Honesty and safety**

- The DS18B20 measures the temperature at its own probe location, not the
  temperature inside cardamom pods. It is not "product core temperature".
- The DHT22 reports relative humidity and a secondary air temperature at its
  sampling point. Relative humidity is **not** cardamom moisture.
- Demo bands (45–55 °C main, 55–65 °C finish) are illustrative only and need
  local practitioner validation. They are not a universal Nepal standard.
- There is **no** relay, fan, damper, heater, fuel feed or other kiln actuator in
  this prototype, and no code path that could drive one.

## Files

| File | Purpose |
|---|---|
| `main.py` | Sampling loop, delivery, offline buffering |
| `sensors.py` | DS18B20 primary + DHT22/DHT11 secondary, sentinel rejection |
| `alerts.py` | LED bands + consecutive over-temperature buzzer |
| `wifi_client.py` | Wi-Fi connect and `POST /api/readings` with `X-Device-Key` |
| `buffer.py` | Bounded offline queue (oldest dropped first, counted) |
| `config.example.py` | Template; copy to `config.py` locally |
| `config.py` | Local settings (tracked today, contains no secrets) |

`wifi_client.py` is deliberately **not** named `network.py`: a firmware file
named `network.py` shadows MicroPython's built-in `network` module, so
`import network` inside it would import the file itself. The architecture note's
`network.py` suggestion would break Wi-Fi on the device.

No `drivers/` folder is needed: official ESP32-S3 MicroPython builds freeze
`onewire`, `ds18x20` and `dht`. If `import ds18x20` fails on your build, install
them from micropython-lib (`mpremote mip install ds18x20`/manual copy) and note
which build you used.

## Wiring (verify against your board)

| Component | Default GPIO | Notes |
|---|---:|---|
| DS18B20 DATA | 4 | 3.3 V, GND, and a 4.7 kΩ pull-up to 3.3 V unless the breakout already has one |
| DHT22 DATA | 5 | Check whether the module has its own pull-up; keep it away from flame, hot exhaust and heavy smoke |
| Buzzer | 6 | Check current draw; use a transistor driver if it exceeds GPIO limits |
| Green LED | 7 | ~220 Ω series resistor |
| Amber LED | 15 | ~220 Ω series resistor |
| Red LED | 16 | ~220 Ω series resistor |

Pin numbers are examples from the project plan, not a guarantee for every
ESP32-S3 variant. Confirm the exposed, safe GPIOs of your exact board first.

### Bench DHT11-only mode

The current bench prototype only has a DHT11. `config.py` therefore sets
`PRIMARY_TEMP_SOURCE = "dht"` and `DHT_MODEL = "DHT11"`, with the earlier bench
bands (25/27/29 °C). In this mode the DHT temperature is sent as `T` and `dhtT`
is `null`, because reporting one module twice would fake two sensors. Switch to
`PRIMARY_TEMP_SOURCE = "ds18b20"` and the 45/55/65 °C demo bands once the DS18B20
probe is wired; that is the contract setup.

## Local alert behavior

| Condition | LEDs | Buzzer |
|---|---|---|
| `T` below main band | Amber | off |
| `T` in main band | Green | off |
| `T` above main band, within finish band | Amber | off |
| `T` above finish band | Red | on after 3 consecutive valid readings |
| Primary temperature invalid/missing | Amber + Red, **never green** | off |

Thresholds and the consecutive count live in `config.py` and are easy to change.

## Configure

```bash
cp firmware/config.example.py firmware/config.py   # laptop only
```

Edit `firmware/config.py`:

- `DEVICE_ID`, and `BATCH_ID` (must be an existing **active** batch).
- `API_URL` = laptop LAN IPv4 address and port, e.g.
  `http://192.168.1.42:3000/api/readings` (never `localhost`).
- `DEVICE_API_KEY` = same value as `DEVICE_API_KEY` in the app's `.env.local`.
- `WIFI_SSID` / `WIFI_PASSWORD` (2.4 GHz), and set `WIFI_ENABLED = True`.
  Leave it `False` for the serial-only bench setup.

`config.py` is tracked in Git today with no secrets. Before adding real
credentials, untrack it (`git rm --cached firmware/config.py`) and ignore it.
The human owner owns the root `.gitignore`.

## Flash and upload

```bash
pip install esptool mpremote
esptool --chip esp32s3 --port COM3 erase_flash
esptool --chip esp32s3 --port COM3 write_flash -z 0x0 ESP32_GENERIC_S3-xxxx.bin

mpremote connect COM3 cp firmware/config.py :config.py
mpremote connect COM3 cp firmware/sensors.py :sensors.py
mpremote connect COM3 cp firmware/alerts.py :alerts.py
mpremote connect COM3 cp firmware/wifi_client.py :wifi_client.py
mpremote connect COM3 cp firmware/buffer.py :buffer.py
mpremote connect COM3 cp firmware/main.py :main.py
```

## Contract payload

One JSON object per accepted reading:

```json
{"batchId": "B-LIVE", "deviceId": "alaichi-01", "seq": 1, "T": 49.3, "RH": 62.0, "dhtT": 34.1}
```

The device never sends `ts`, `receivedAt`, `source` or `valid`; the server owns
them. `RH: null` / `dhtT: null` mean "sensor unavailable", not zero.

## Offline behavior

- Every sample keeps local alerts running regardless of Wi-Fi.
- A reading that cannot be delivered is pushed to a bounded queue
  (`OFFLINE_BUFFER_MAX`, default 60, oldest dropped first and counted) and
  printed as exactly one JSON line for the serial bridge.
- On reconnect, buffered readings are re-sent in sequence order before newer
  ones, so the server sees repeats/ordering rather than silent loss.
- An invalid primary temperature produces no payload at all: the loop shows the
  fault LEDs and prints a diagnostic line. `seq` only advances for readings that
  were actually produced, so a sensor fault is not disguised as a data gap.

## Tests

Hardware checks (do these on the real board):

1. Repeated DS18B20 reads at ~10 s, values plausible for the room.
2. Disconnect the DS18B20 data line: loop keeps running, LEDs show fault, no
   JSON line with `-127` or `85.0` is emitted.
3. Disconnect the DHT22: `RH`/`dhtT` become `null` while `T` keeps flowing.
4. Wi-Fi off: LEDs and buzzer still respond; JSON lines appear on serial.
5. Wi-Fi on: readings appear on `/dashboard` with the `LIVE` badge.
6. Drop Wi-Fi for a minute, then restore it: buffered readings arrive in order
   and `GET /api/devices/alaichi-01/health` reports the duplicates/gaps honestly.
7. Heat the probe carefully above the finish band for 3+ samples: red LED and
   buzzer, never a green "normal" state.

Serial bridge fallback: see `scripts/serial-bridge/README.md`.

## Not implemented / limitations

- No field validation in a real kiln has been done.
- No offline time synchronisation; the server stamps arrival time, so a batch of
  buffered readings shows a burst of nearly identical `ts` values.
- The DS18B20 sentinel check rejects an exact 85.0 °C reading because a power-on
  default is indistinguishable from a real value at that temperature.
