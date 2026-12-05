import json
import time
import network
import config

try:
    import urequests as requests
except ImportError:
    import requests

wlan = None


def get_wlan():
    global wlan
    if wlan is None:
        wlan = network.WLAN(network.STA_IF)
    return wlan


def connect_wifi():
    if not config.WIFI_ENABLED:
        return False

    try:
        w = get_wlan()
        w.active(True)
        if w.isconnected():
            return True

        # soft reboot leaves sta connecting sometimes, clear it first
        try:
            w.disconnect()
            time.sleep_ms(100)
        except Exception:
            pass

        print("connecting wifi:", config.WIFI_SSID)
        try:
            w.connect(config.WIFI_SSID, config.WIFI_PASSWORD)
        except OSError:
            w.active(False)
            time.sleep_ms(200)
            w.active(True)
            w.connect(config.WIFI_SSID, config.WIFI_PASSWORD)

        end = time.ticks_add(time.ticks_ms(), config.WIFI_CONNECT_TIMEOUT_SEC * 1000)
        while not w.isconnected():
            if time.ticks_diff(end, time.ticks_ms()) <= 0:
                print("wifi timeout")
                return False
            time.sleep_ms(250)

        print("wifi ip:", w.ifconfig()[0])
        return True
    except Exception as e:
        print("wifi err:", e)
        return False


def post_reading(data):
    w = get_wlan()
    if not (w.active() and w.isconnected()):
        if not connect_wifi():
            return False

    headers = {
        "Content-Type": "application/json",
        "X-Device-Key": config.DEVICE_API_KEY,
    }
    resp = None
    try:
        try:
            resp = requests.post(
                config.API_URL,
                data=json.dumps(data),
                headers=headers,
                timeout=config.HTTP_TIMEOUT_SEC,
            )
        except TypeError:
            resp = requests.post(config.API_URL, data=json.dumps(data), headers=headers)

        if 200 <= resp.status_code < 300:
            return True
        print("post failed:", resp.status_code)
        return False
    except Exception as e:
        print("post err:", e)
        return False
    finally:
        # always close or esp32 leaks sockets and crashes
        if resp is not None:
            try:
                resp.close()
            except Exception:
                pass
