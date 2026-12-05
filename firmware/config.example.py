# Alaichi ESP32-S3 edge configuration TEMPLATE.
# Copy to firmware/config.py on the laptop, then upload config.py to the board.
# Never commit real Wi-Fi passwords or device API keys.

# Identity sent to POST /api/readings. BATCH_ID must be an existing ACTIVE batch.
DEVICE_ID = "alaichi-01"
BATCH_ID = "B-LIVE"

# Sampling cadence in seconds. DHT22 supports ~2 s; 10 s matches the contract.
SAMPLE_INTERVAL_SEC = 10

# Contract primary sensor is the DS18B20. Set to "dht" ONLY for the bench
# DHT11/DHT22-only prototype, where the module's temperature is sent as T.
PRIMARY_TEMP_SOURCE = "ds18b20"

# Pins: verify against your exact ESP32-S3 board, these are the planned pins.
PIN_DS18B20 = 4
PIN_DHT = 5
PIN_BUZZER = 6
PIN_LED_GREEN = 7
PIN_LED_AMBER = 15
PIN_LED_RED = 16

# "DHT22" (contract secondary sensor) or "DHT11" (bench module).
DHT_MODEL = "DHT22"

# Flip to False if the buzzer is active-low.
BUZZER_ACTIVE_HIGH = True

# Demo-only local alert thresholds. These mirror the demo process profile and
# are NOT a validated drying recipe or a universal Nepal standard.
TEMP_MAIN_MIN = 45.0
TEMP_MAIN_MAX = 55.0
TEMP_FINISH_MAX = 65.0
OVER_TEMP_CONSECUTIVE_LIMIT = 3

# DS18B20 12-bit conversion takes up to 750 ms; the loop waits for it.
DS18B20_CONVERSION_MS = 750

# Wi-Fi delivery. Keep WIFI_ENABLED = False for the serial-only bench setup.
WIFI_ENABLED = True
WIFI_SSID = "YOUR_2_4GHZ_WIFI_SSID"
WIFI_PASSWORD = "YOUR_WIFI_PASSWORD"
# Laptop LAN IPv4 address, never localhost. Must match DEVICE_API_KEY in .env.local.
API_URL = "http://192.168.1.100:3000/api/readings"
DEVICE_API_KEY = "replace-with-local-device-api-key"
WIFI_CONNECT_TIMEOUT_SEC = 15
HTTP_TIMEOUT_SEC = 5

# Bounded offline queue: oldest readings are dropped first if it fills up.
OFFLINE_BUFFER_MAX = 60
