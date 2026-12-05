"""
Wi-Fi connection and JSON delivery to the Alaichi dashboard API.

NOTE ON THE FILE NAME: the architecture note suggested `network.py`, but that
name shadows MicroPython's built-in `network` module on the device (a file
called network.py that does `import network` imports itself). `wifi_client.py`
keeps Wi-Fi access working; the functions are the same.

The device sends only batchId, deviceId, seq, T, RH and dhtT. The server owns
ts, receivedAt, source and validity. Network failures return False so the caller
can buffer the payload instead of blocking the sampling loop.
"""

import json
import time

import network

import config

try:
    import urequests as requests
except ImportError:
    import requests

_wlan = None


def get_wlan():
    global _wlan
    if _wlan is None:
        _wlan = network.WLAN(network.STA_IF)
    return _wlan


def is_connected():
    if not getattr(config, "WIFI_ENABLED", False):
        return False
    try:
        wlan = get_wlan()
        return bool(wlan.active() and wlan.isconnected())
    except Exception as e:
        print("wifi state error:", e)
        return False


def connect_wifi():
    """Connect once with a bounded wait. Never loops forever."""
    if not getattr(config, "WIFI_ENABLED", False):
        return False

    if is_connected():
        return True

    try:
        wlan = get_wlan()
        wlan.active(True)

        # A soft reboot can leave the interface in a half-connected state.
        try:
            wlan.disconnect()
            time.sleep_ms(100)
        except Exception:
            pass

        print("connecting wifi:", config.WIFI_SSID)
        try:
            wlan.connect(config.WIFI_SSID, config.WIFI_PASSWORD)
        except OSError:
            wlan.active(False)
            time.sleep_ms(200)
            wlan.active(True)
            wlan.connect(config.WIFI_SSID, config.WIFI_PASSWORD)

        deadline = time.ticks_add(
            time.ticks_ms(), config.WIFI_CONNECT_TIMEOUT_SEC * 1000
        )
        while not wlan.isconnected():
            if time.ticks_diff(deadline, time.ticks_ms()) <= 0:
                print("wifi connect timeout")
                return False
            time.sleep_ms(250)

        print("wifi ip:", wlan.ifconfig()[0])
        return True
    except Exception as e:
        print("wifi connect error:", e)
        return False


def build_headers():
    return {
        "Content-Type": "application/json",
        "X-Device-Key": config.DEVICE_API_KEY,
    }


def post_reading(payload):
    """Send one reading. Returns True only for a 2xx response."""
    if not is_connected() and not connect_wifi():
        return False

    body = json.dumps(payload)
    response = None
    try:
        try:
            response = requests.post(
                config.API_URL,
                data=body,
                headers=build_headers(),
                timeout=config.HTTP_TIMEOUT_SEC,
            )
        except TypeError:
            # Older urequests builds do not accept the timeout keyword.
            response = requests.post(config.API_URL, data=body, headers=build_headers())

        if 200 <= response.status_code < 300:
            return True

        print("post rejected:", response.status_code)
        return False
    except Exception as e:
        print("post error:", e)
        return False
    finally:
        # Sockets must be closed or the ESP32 eventually runs out of them.
        if response is not None:
            try:
                response.close()
            except Exception:
                pass
