import json
import time
import config
import sensors
import alerts


def run():
    print("starting alaichi dht11 loop:", config.DEVICE_ID)
    out = alerts.init_outputs()
    dht = sensors.init_dht11(config.PIN_DHT11)

    seq = 0
    over_cnt = 0

    while True:
        t0 = time.ticks_ms()

        t, rh = sensors.read_dht11(dht)
        band, _, over_cnt = alerts.update_alerts(out, t, over_cnt)

        if t is None:
            print("bad dht11 temp, skipping. band=", band, "rh=", rh)
        else:
            seq += 1
            msg = {
                "batchId": config.BATCH_ID,
                "deviceId": config.DEVICE_ID,
                "seq": seq,
                "T": t,
                "RH": rh,
                "dhtT": None,
            }
            print(json.dumps(msg))

        left = (config.SAMPLE_INTERVAL_SEC * 1000) - time.ticks_diff(time.ticks_ms(), t0)
        if left > 0:
            time.sleep_ms(left)


if __name__ == "__main__":
    run()
