from machine import Pin
import config


def buzz(pin, on):
    if config.BUZZER_ACTIVE_HIGH:
        pin.value(1 if on else 0)
    else:
        pin.value(0 if on else 1)


def init_outputs():
    out = {
        "g": Pin(config.PIN_LED_GREEN, Pin.OUT, value=0),
        "a": Pin(config.PIN_LED_AMBER, Pin.OUT, value=0),
        "r": Pin(config.PIN_LED_RED, Pin.OUT, value=0),
        "b": Pin(config.PIN_BUZZER, Pin.OUT),
    }
    buzz(out["b"], False)
    return out


def get_band(t):
    if t is None:
        return "fault"
    if t < config.TEMP_MAIN_MIN:
        return "low"
    if t <= config.TEMP_MAIN_MAX:
        return "main"
    if t <= config.TEMP_FINAL_MAX:
        return "final"
    return "over"


def update_alerts(out, t, cnt):
    band = get_band(t)

    if band == "main":
        out["g"].value(1)
        out["a"].value(0)
        out["r"].value(0)
    elif band == "low" or band == "final":
        out["g"].value(0)
        out["a"].value(1)
        out["r"].value(0)
    elif band == "over":
        out["g"].value(0)
        out["a"].value(0)
        out["r"].value(1)
    else:
        # amber + red means sensor fault, don't show green
        out["g"].value(0)
        out["a"].value(1)
        out["r"].value(1)

    if band == "over":
        cnt += 1
        beeping = cnt >= config.OVER_TEMP_CONSECUTIVE_LIMIT
    else:
        cnt = 0
        beeping = False

    buzz(out["b"], beeping)
    return band, beeping, cnt
