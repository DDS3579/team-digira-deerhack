# Alaichi ESP32-S3 MicroPython Firmware (DHT11-only)

MicroPython firmware for the **Alaichi** cardamom-drying bench prototype (Person 4), configured for a single **DHT11** temperature + humidity module.

## Hardware & Pin Plan

Verify that these GPIOs are exposed and safe on your exact ESP32-S3 development board before wiring:

| Component | Default GPIO | Electrical / Placement Notes |
|---|---:|---|
| DHT11 DATA | `4` | 3.3 V / 5 V per module spec; check if breakout includes a pull-up resistor |
| Buzzer | `6` | Check current draw; use a transistor driver if it exceeds safe GPIO current. Set `BUZZER_ACTIVE_HIGH` in `config.py` |
| Green LED | `7` | ~220 Ω series resistor |
| Amber LED | `15` | ~220 Ω series resistor |
| Red LED | `16` | ~220 Ω series resistor |

> **Honesty & Safety:**
> - **DHT11 operating limit:** A standard DHT11 is rated for **0–50 °C** and **20–80% / 20–90% RH** (±2 °C, ±5% RH). Do **not** expose it to flame, heavy smoke, or real kiln temperatures above its rated range.
> - DHT11 measures ambient air temperature and relative humidity at its module location; it does **not** measure moisture inside cardamom pods.
> - Because only one DHT11 module is used, `T` carries the DHT11 temperature, `RH` carries relative humidity (or `null` on read error), and `dhtT` is sent as `null` to keep the Section 6.1 API contract intact.
> - Do **not** connect mains voltage, relays, motors, fans, servos, or kiln-control actuators.

## Local Alert Behaviour (`alerts.py`)

Alerts run on the ESP32-S3 itself and continue working even if Wi-Fi or the laptop is offline:

- **Below 45.0 °C (`low`)**: Amber LED ON
- **45.0 °C to 55.0 °C (`main`)**: Green LED ON
- **Above 55.0 °C to 65.0 °C (`final`)**: Amber LED ON
- **Above 65.0 °C (`over`)**: Red LED ON; **buzzer activates after 3 consecutive valid readings > 65.0 °C** (~30 s at 10 s cadence)
- **Invalid / failed temperature (`fault`)**: Amber + Red LEDs ON, Green LED OFF, buzzer OFF

## 1. Flash MicroPython to ESP32-S3

1. Download the MicroPython `.bin` build for your exact ESP32-S3 board from [micropython.org/download](https://micropython.org/download/) (e.g., `ESP32_GENERIC_S3`).
2. Put the board into bootloader mode if needed (hold `BOOT`, tap `RST`, release `BOOT`), then erase and flash:

```bash
pip install esptool mpremote
esptool --chip esp32s3 --port COM3 erase_flash
esptool --chip esp32s3 --port COM3 write_flash -z 0x0 ESP32_GENERIC_S3-xxxx.bin
```

*(Replace `COM3` with your actual serial port, e.g. `/dev/ttyACM0` on Linux or `/dev/cu.usbmodem*` on macOS.)*

## 2. Check Built-in Drivers

Open the MicroPython REPL (`mpremote connect COM3 repl` or Thonny) and run:

```python
import dht, urequests
```

Official `ESP32_GENERIC_S3` builds include `dht` and `urequests` (or `requests`) built in, so no extra `firmware/drivers/` files are needed for DHT11.

## 3. Configure Local Secrets (`firmware/config.py`)

Copy `firmware/config.example.py` to `firmware/config.py` (if not already present) and edit only your local `firmware/config.py`:

- Set `WIFI_SSID` and `WIFI_PASSWORD` (2.4 GHz network).
- Set `API_URL` to your laptop's LAN IPv4 address on port 3000, e.g. `http://192.168.1.42:3000/api/readings` (never `localhost`).
- Set `DEVICE_API_KEY` to match `DEVICE_API_KEY` in the laptop app's `.env.local`.

**Never commit real Wi-Fi passwords or `DEVICE_API_KEY` values to Git.**

## 4. Upload Firmware to the ESP32-S3

Using `mpremote`:

```bash
mpremote connect COM3 cp firmware/config.py :config.py
mpremote connect COM3 cp firmware/sensors.py :sensors.py
mpremote connect COM3 cp firmware/alerts.py :alerts.py
mpremote connect COM3 cp firmware/wifi_client.py :wifi_client.py
mpremote connect COM3 cp firmware/main.py :main.py
```

Or open the files in **Thonny** and save them to the MicroPython device root (`/`).

## 5. Test Step-by-Step

### A. Sensor & Serial JSON Test (Wi-Fi Off)

1. Temporarily set `WIFI_ENABLED = False` in `config.py`.
2. Reset the board and open the serial monitor (`mpremote connect COM3`).
3. Every 10 seconds you should see one JSON line like:

```json
{"batchId": "B-LIVE", "deviceId": "alaichi-01", "seq": 1, "T": 27.0, "RH": 62.0, "dhtT": null}
```

4. Unplug DHT11 DATA briefly to confirm read failures trigger the Amber + Red fault LEDs without crashing the loop.

### B. HTTP POST Test (Wi-Fi On)

1. Start the Next.js app on the laptop bound to all interfaces:
   ```bash
   npm run dev -- --hostname 0.0.0.0
   ```
2. Ensure port `3000` is allowed through the laptop firewall and `B-LIVE` exists in the backend.
3. Set `WIFI_ENABLED = True` in `config.py` and reset the ESP32-S3.
4. Confirm readings appear on `/dashboard` with the `LIVE` badge.

### C. Serial Bridge Fallback (`scripts/serial-bridge.js`)

If Wi-Fi is unavailable, close Thonny/`mpremote` so the COM port is free, then run the Node serial bridge on the laptop (see `scripts/serial-bridge.js` for required `DEVICE_API_KEY` and `--port` options).
