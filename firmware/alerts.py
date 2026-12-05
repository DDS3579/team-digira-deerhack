"""
Local alert outputs: three LEDs plus a buzzer.

This runs entirely on the ESP32-S3 and keeps working with Wi-Fi and the laptop
offline. It is an indicator only; there is no relay, fan, damper, heater or
fuel actuator anywhere in this prototype.

Band thresholds come from the demo-only config values. They are not a validated
drying recipe.
"""

from machine import Pin

import config


def buzz(pin, on):
    if config.BUZZER_ACTIVE_HIGH:
        pin.value(1 if on else 0)
    else:
        pin.value(0 if on else 1)


def init_outputs():
    outputs = {
        "green": Pin(config.PIN_LED_GREEN, Pin.OUT, value=0),
        "amber": Pin(config.PIN_LED_AMBER, Pin.OUT, value=0),
        "red": Pin(config.PIN_LED_RED, Pin.OUT, value=0),
        "buzzer": Pin(config.PIN_BUZZER, Pin.OUT),
    }
    buzz(outputs["buzzer"], False)
    return outputs


def get_band(temperature_c):
    """low < main_min <= main <= main_max < finish <= finish_max < over."""
    if temperature_c is None:
        return "fault"
    if temperature_c < config.TEMP_MAIN_MIN:
        return "low"
    if temperature_c <= config.TEMP_MAIN_MAX:
        return "main"
    if temperature_c <= config.TEMP_FINISH_MAX:
        return "finish"
    return "over"


def update_alerts(outputs, temperature_c, over_count):
    """
    Update LEDs from the latest valid temperature and return
    (band, buzzer_on, consecutive_over_count).

    A missing primary temperature shows amber + red and never green, so a
    sensor fault is not mistaken for a normal reading. The buzzer sounds only
    after OVER_TEMP_CONSECUTIVE_LIMIT consecutive readings above the finish
    limit, so one noisy packet cannot trigger a local alarm.
    """
    band = get_band(temperature_c)

    if band == "main":
        outputs["green"].value(1)
        outputs["amber"].value(0)
        outputs["red"].value(0)
    elif band == "low" or band == "finish":
        outputs["green"].value(0)
        outputs["amber"].value(1)
        outputs["red"].value(0)
    elif band == "over":
        outputs["green"].value(0)
        outputs["amber"].value(0)
        outputs["red"].value(1)
    else:
        # Fault: amber + red, green off.
        outputs["green"].value(0)
        outputs["amber"].value(1)
        outputs["red"].value(1)

    if band == "over":
        over_count += 1
        buzzer_on = over_count >= config.OVER_TEMP_CONSECUTIVE_LIMIT
    else:
        over_count = 0
        buzzer_on = False

    buzz(outputs["buzzer"], buzzer_on)
    return band, buzzer_on, over_count
