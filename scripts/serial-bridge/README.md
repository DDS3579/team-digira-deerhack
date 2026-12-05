# Alaichi USB Serial → HTTP bridge

Fallback path when the ESP32-S3 cannot reach the laptop over Wi-Fi. The bridge
reads the firmware's `print(json.dumps(payload))` lines and forwards each one to
`POST /api/readings` with the `X-Device-Key` header.

It does **not** bypass the server: the backend still validates the payload,
rejects duplicates and assigns `ts`, `receivedAt`, `source` and `valid`.

## Requirements

- Node.js 18+ (uses the global `fetch`).
- No npm dependencies required for `--stdin` or for Windows COM ports.
- On macOS/Linux serial ports, `serialport` would be needed — the team has not
  approved adding that dependency, so use Wi-Fi or `--stdin` until it is.

## Run

Close Thonny/mpremote first so the COM port is free.

```bash
# Windows COM port native fallback (.NET SerialPort via PowerShell)
DEVICE_API_KEY=your-key node scripts/serial-bridge/bridge.js --port COM3

# Point at a different host/port (the Next app default here is port 3000)
DEVICE_API_KEY=your-key node scripts/serial-bridge/bridge.js --port COM3 \
  --url http://192.168.1.42:3000/api/readings
```

Options: `--port`, `--baud` (default 115200), `--url`, `--key`, `--stdin`.
Equivalent env vars: `SERIAL_PORT`, `SERIAL_BAUD`, `ALAICHI_API_URL`,
`DEVICE_API_KEY`.

## Test without hardware

```bash
DEVICE_API_KEY=test-device-key node scripts/serial-bridge/bridge.js \
  --stdin --url http://127.0.0.1:3005/api/readings
# then type/paste one JSON line per reading:
{"batchId":"B-LIVE","deviceId":"alaichi-01","seq":1,"T":49.3,"RH":62.0,"dhtT":null}
```

Expected output: `[bridge] Forwarded seq=1 T=49.3`, and the reading appears in
`GET /api/batches/B-LIVE`.

## Behavior

- Only lines starting with `{` are parsed; diagnostic prints are ignored.
- Fields other than `batchId`, `deviceId`, `seq`, `T`, `RH`, `dhtT` are dropped.
- Readings are forwarded in order through a bounded queue (500 entries). Network
  failures retry up to 3 times with backoff; `4xx` rejections are reported and
  not retried, because the payload itself is wrong.
- If the ESP32 was offline, the firmware re-sends its own buffered readings in
  sequence order when Wi-Fi returns; buffered readings are printed on serial
  only while undelivered, so lines are not duplicated once Wi-Fi works.

## Legacy file

`scripts/serial-bridge.js` (repository root) is the earlier single-file version
of this bridge. This folder is the documented location; the legacy file was left
untouched and can be removed by the owner once the team is happy with this one.
