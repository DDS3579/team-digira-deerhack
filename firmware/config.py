"""
Local bench configuration for the Alaichi ESP32-S3 prototype.

This file is tracked in Git today and contains no secrets. If you add real
Wi-Fi credentials or a device key here, untrack it first:
    git rm --cached firmware/config.py
and add firmware/config.py to .gitignore (the human owner owns the root file).

Current bench setup: DHT11 only, serial-only delivery, bench temperature bands
from the earlier DHT11 demo. Switch PRIMARY_TEMP_SOURCE to "ds18b20" once the
DS18B20 probe is wired.
"""

DEVICE_ID = "alaichi-01"
BATCH_ID = "B-LIVE"

SAMPLE_INTERVAL_SEC = 3  # DHT11 needs at least ~2 s between reads

# Bench prototype has no DS18B20 yet, so the DHT11 module supplies T.
PRIMARY_TEMP_SOURCE = "dht"
PIN_DS18B20 = 4
PIN_DHT = 4
DHT_MODEL = "DHT11"

PIN_BUZZER = 6
PIN_LED_GREEN = 7
PIN_LED_AMBER = 15
PIN_LED_RED = 16
BUZZER_ACTIVE_HIGH = True

# Bench demo thresholds (the kiln demo profile uses 45 / 55 / 65).
TEMP_MAIN_MIN = 25.0
TEMP_MAIN_MAX = 27.0
TEMP_FINISH_MAX = 29.0
OVER_TEMP_CONSECUTIVE_LIMIT = 3

DS18B20_CONVERSION_MS = 750

# Serial-only bench mode. To use Wi-Fi, set WIFI_ENABLED = True and fill in your
# own 2.4 GHz credentials locally (do not commit them).
WIFI_ENABLED = False
WIFI_SSID = ""
WIFI_PASSWORD = ""
API_URL = "http://192.168.1.100:3000/api/readings"
DEVICE_API_KEY = ""
WIFI_CONNECT_TIMEOUT_SEC = 15
HTTP_TIMEOUT_SEC = 5

OFFLINE_BUFFER_MAX = 60
