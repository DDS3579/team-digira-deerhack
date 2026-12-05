"""
Sensor acquisition for the Alaichi ESP32-S3 edge prototype.

Primary: DS18B20 on the OneWire bus (process-profile temperature).
Secondary: DHT22 (or the bench DHT11) for relative humidity and secondary
temperature. A DHT failure never discards a valid primary temperature.
"""

import math
import time

from machine import Pin

import config


def ok_num(value):
    """MicroPython-safe finite number check."""
    if value is None:
        return False
    try:
        return not math.isnan(value) and not math.isinf(value)
    except TypeError:
        return False


# --------------------------------------------------------------------------
# Primary temperature: DS18B20
# --------------------------------------------------------------------------

def init_primary():
    """
    Set up the OneWire bus and return {"driver", "rom"} for the first DS18B20,
    or None when the sensor is missing/unusable. The caller must treat None as
    "primary temperature unavailable" and never substitute another value.
    """
    if getattr(config, "PRIMARY_TEMP_SOURCE", "ds18b20") != "ds18b20":
        # Bench mode: the DHT module supplies T. Not the contract primary sensor.
        print("primary temp source is dht (bench mode)")
        return None

    try:
        import onewire
        import ds18x20
    except ImportError:
        print("onewire/ds18x20 not frozen in this build; see firmware/README.md")
        return None

    try:
        bus = onewire.OneWire(Pin(config.PIN_DS18B20))
        driver = ds18x20.DS18X20(bus)
        roms = driver.scan()
    except Exception as e:
        print("ds18b20 init error:", e)
        return None

    if not roms:
        print("no ds18b20 found on gpio", config.PIN_DS18B20)
        return None

    print("ds18b20 devices found:", len(roms))
    return {"driver": driver, "rom": roms[0]}


def validate_primary(raw):
    """
    Reject sentinels and implausible values instead of sending them as air
    temperature: -127 C means a disconnected probe, 85.0 C is the power-on
    default when a conversion did not complete, and values outside the DS18B20
    range are not usable process data.
    """
    if not ok_num(raw):
        return None
    if raw == 85.0:
        return None
    if raw == -127.0:
        return None
    if raw < -55.0 or raw > 125.0:
        return None
    return round(raw, 3)


def read_primary(state):
    if state is None:
        return None

    try:
        state["driver"].convert_temp()
        time.sleep_ms(getattr(config, "DS18B20_CONVERSION_MS", 750))
        raw = state["driver"].read_temp(state["rom"])
    except Exception as e:
        print("ds18b20 read error:", e)
        return None

    value = validate_primary(raw)
    if value is None:
        print("ds18b20 value rejected:", raw)
    return value


# --------------------------------------------------------------------------
# Secondary: DHT22 / DHT11
# --------------------------------------------------------------------------

def init_dht():
    """Create the DHT sensor, or return None if the module is unusable."""
    try:
        import dht
    except ImportError:
        print("dht module not frozen in this build")
        return None

    pin = Pin(config.PIN_DHT)
    model = getattr(config, "DHT_MODEL", "DHT22").upper()
    try:
        if model == "DHT11":
            sensor = dht.DHT11(pin)
        else:
            sensor = dht.DHT22(pin)
    except Exception as e:
        print("dht init error:", e)
        return None

    print("dht ready on gpio", config.PIN_DHT, "model", model)
    return sensor


def _dht_temperature_limits():
    if getattr(config, "DHT_MODEL", "DHT22").upper() == "DHT11":
        return 0.0, 50.0
    return -40.0, 80.0


def read_secondary(sensor):
    """
    Return (RH, secondary temperature). Either value is None when unavailable.
    The DHT read is wrapped so one bad measurement cannot stop sampling.
    """
    if sensor is None:
        return None, None

    try:
        sensor.measure()
    except Exception as e:
        print("dht read failed:", e)
        return None, None

    temp = None
    humidity = None
    low, high = _dht_temperature_limits()

    try:
        raw_t = sensor.temperature()
        if ok_num(raw_t) and low <= raw_t <= high:
            temp = round(raw_t, 2)
        elif raw_t is not None:
            print("dht temperature outside rated range:", raw_t)
    except Exception as e:
        print("dht temperature error:", e)

    try:
        raw_h = sensor.humidity()
        if ok_num(raw_h) and 0.0 <= raw_h <= 100.0:
            humidity = round(raw_h, 2)
        elif raw_h is not None:
            print("dht humidity outside 0..100:", raw_h)
    except Exception as e:
        print("dht humidity error:", e)

    return humidity, temp
