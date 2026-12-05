PIN_DHT11 = 4
PIN_BUZZER = 6
PIN_LED_GREEN = 7
PIN_LED_AMBER = 15
PIN_LED_RED = 16

BUZZER_ACTIVE_HIGH = True  # flip to False if your buzzer beeps on 0

DEVICE_ID = "alaichi-01"
BATCH_ID = "B-LIVE"
SAMPLE_INTERVAL_SEC = 3  # dht11 needs at least 1-2s between reads

# demo thresholds for dht11 (real kiln bands in Context.md are 45/55/65)
TEMP_MAIN_MIN = 25.0
TEMP_MAIN_MAX = 27.0
TEMP_FINAL_MAX = 29.0
OVER_TEMP_CONSECUTIVE_LIMIT = 3
