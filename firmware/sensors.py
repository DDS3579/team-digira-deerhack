import math
from machine import Pin
import dht


def init_dht11(pin):
    s = dht.DHT11(Pin(pin))
    print("dht11 ready on gpio", pin)
    return s


def ok_num(v):
    return v is not None and not math.isnan(v) and not math.isinf(v)


def read_dht11(s):
    if s is None:
        return None, None

    try:
        s.measure()
    except Exception as e:
        print("dht11 read failed:", e)
        return None, None

    t = None
    h = None

    try:
        raw_t = s.temperature()
        if ok_num(raw_t):
            t = round(raw_t, 2)
    except Exception as e:
        print("dht11 temp err:", e)

    try:
        raw_h = s.humidity()
        if ok_num(raw_h) and 0.0 <= raw_h <= 100.0:
            h = round(raw_h, 2)
    except Exception as e:
        print("dht11 hum err:", e)

    return t, h
