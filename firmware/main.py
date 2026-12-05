"""
Alaichi ESP32-S3 edge loop.

Samples the primary temperature and the DHT secondary sensor, updates local
LED/buzzer alerts, and delivers one contract JSON object per reading:

    {"batchId", "deviceId", "seq", "T", "RH", "dhtT"}

Delivery rules:
- Post over Wi-Fi with X-Device-Key.
- If delivery fails, keep the payload in a bounded offline buffer (oldest first)
  and print exactly one JSON line so the USB serial bridge can forward it.
- Local alerts never depend on Wi-Fi or the laptop.

There is no actuator control of any kind in this firmware.
"""

import json
import time

import config
import sensors
import alerts
import wifi_client
import buffer


def build_payload(seq, temperature, humidity, dht_temperature):
    return {
        "batchId": config.BATCH_ID,
        "deviceId": config.DEVICE_ID,
        "seq": seq,
        "T": temperature,
        "RH": humidity,
        "dhtT": dht_temperature,
    }


def flush_buffer(offline):
    """
    Resend buffered readings in sequence order after reconnect. Stops at the
    first failure so the queue is never reordered.
    """
    while not offline.empty():
        payload = offline.peek()
        if not wifi_client.post_reading(payload):
            return
        offline.pop()
        print("resent buffered seq", payload["seq"])

    if offline.dropped() > 0:
        print("offline buffer dropped readings:", offline.dropped())


def deliver(payload, offline):
    """
    Deliver a reading without breaking sequence order. Returns True when the
    server accepted it (directly or after a buffered flush).
    """
    if offline.empty() and wifi_client.post_reading(payload):
        return True

    offline.push(payload)
    flush_buffer(offline)

    if not offline.empty():
        # Serial fallback: one JSON object per line, no diagnostics mixed in.
        print(json.dumps(payload))
        return False
    return True


def run():
    print("alaichi edge starting:", config.DEVICE_ID)
    outputs = alerts.init_outputs()
    primary = sensors.init_primary()
    dht_sensor = sensors.init_dht()
    offline = buffer.OfflineBuffer(getattr(config, "OFFLINE_BUFFER_MAX", 60))

    if getattr(config, "WIFI_ENABLED", False):
        wifi_client.connect_wifi()

    seq = 0
    over_count = 0

    while True:
        started = time.ticks_ms()

        if getattr(config, "PRIMARY_TEMP_SOURCE", "ds18b20") == "dht":
            # Bench mode: one DHT module supplies T. Reporting the same module
            # again as dhtT would pretend there are two sensors.
            humidity, bench_temperature = sensors.read_secondary(dht_sensor)
            temperature = bench_temperature
            dht_temperature = None
        else:
            temperature = sensors.read_primary(primary)
            humidity, dht_temperature = sensors.read_secondary(dht_sensor)

        band, buzzer_on, over_count = alerts.update_alerts(
            outputs, temperature, over_count
        )

        if temperature is None:
            # Invalid primary temperature: local fault LEDs only, no fake value.
            print("primary temperature unavailable; band=", band)
        else:
            seq += 1
            payload = build_payload(seq, temperature, humidity, dht_temperature)
            delivered = deliver(payload, offline)
            if delivered:
                print("seq", seq, "T", temperature, "RH", humidity, "band", band)
            else:
                print("seq", seq, "buffered; offline queue size", offline.size())

        elapsed = time.ticks_diff(time.ticks_ms(), started)
        remaining = config.SAMPLE_INTERVAL_SEC * 1000 - elapsed
        if remaining > 0:
            time.sleep_ms(remaining)


if __name__ == "__main__":
    run()
