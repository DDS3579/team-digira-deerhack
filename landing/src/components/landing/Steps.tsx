"use client";

import { useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from "react";
import { Arrow } from "./Arrow";
import { Pic } from "./Pic";

const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

const list = [
  {
    t: "Sense",
    b: "A DS18B20 probe reads kiln-side temperature; a DHT22 reads humidity at a cooler point.",
    img: "10-step-probe.webp",
    alt: "Temperature probe resting among dried cardamom pods",
  },
  {
    t: "Alert",
    b: "The ESP32 checks temperature bands itself and runs the buzzer and LEDs locally.",
    img: "11-step-alert.webp",
    alt: "Green LED and a buzzer on a breadboard",
  },
  {
    t: "Record",
    b: "The operator enters batch weights. Weight remaining is calculated from them.",
    img: "12-step-scale.webp",
    alt: "Dried cardamom pods in a tray on a digital scale",
  },
  {
    t: "Review",
    b: "The dashboard tracks exposure, data gaps, and advisory checks, and prints a traceable batch passport.",
    img: "13-step-card.webp",
    alt: "Printed batch record on a clipboard beside dried cardamom",
  },
];

export function Steps() {
  const [a, setA] = useState(0);
  const [tx, setTx] = useState<number | null>(null);
  const cur = list[a];
  const pv = () => setA((v) => Math.max(0, v - 1));
  const nx = () => setA((v) => Math.min(list.length - 1, v + 1));

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") pv();
    if (e.key === "ArrowRight") nx();
  };

  const onTouchStart = (e: TouchEvent) => setTx(e.touches[0].clientX);
  const onTouchEnd = (e: TouchEvent) => {
    if (tx === null) return;
    const d = tx - e.changedTouches[0].clientX;
    if (d > 40) nx();
    if (d < -40) pv();
    setTx(null);
  };

  return (
    <section
      id="how-it-works"
      aria-roledescription="carousel"
      aria-label="How It Works steps"
      onKeyDown={onKey}
      className={`${main} scroll-mt-24 overflow-x-clip py-14 md:py-20 lg:py-28`}
    >
      <div className="flex items-end justify-between gap-8">
        <div>
          <h2 className="text-[clamp(2.1rem,3.6vw,4.5rem)] font-normal leading-[1.05] tracking-[-0.035em] text-[#161616]">
            Designed for the
            <br />
            Drying Room
          </h2>
        </div>
        <p className="hidden max-w-[360px] text-right text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a] lg:block">
          Four plain steps, from the probe to a printed batch card.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="relative z-20 flex items-end justify-between lg:col-span-3 lg:h-[520px] lg:flex-col lg:items-start lg:justify-between 2xl:h-[620px]">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-[72px] font-light leading-none tracking-[-0.035em] text-[#161616]">
                0{a + 1}
              </span>
              <span className="text-[20px] text-[#6f6f6a]">/04</span>
            </div>
            <p className="mt-2 text-[14px] text-[#6f6f6a]">{cur.t}</p>
          </div>
          <div className="flex gap-2">
            <Arrow dir="prev" onClick={pv} disabled={a === 0} label="Previous step" />
            <Arrow dir="next" onClick={nx} disabled={a === list.length - 1} label="Next step" />
          </div>
        </div>

        <div
          className="overflow-hidden lg:col-span-9"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div
            className="step-track flex transition-transform duration-300 ease-out"
            style={{ "--m": a, "--d": Math.min(a, list.length - 2) } as CSSProperties}
          >
            {list.map((x, i) => (
              <div key={x.t} className="w-full shrink-0 sm:w-1/2 sm:pr-4">
                <div
                  onClick={() => setA(i)}
                  className="relative h-[440px] w-full cursor-pointer overflow-hidden rounded-[24px] sm:h-[520px] 2xl:h-[620px]"
                >
                  <Pic src={x.img} alt={x.alt} fill sizes="(min-width: 640px) 40vw, 100vw" />
                  <div className="absolute inset-0 bg-black/25" />
                  <span className="relative z-10 inline-block p-6 text-[13px] font-normal text-white/80">
                    0{i + 1}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 z-10 p-6 text-white">
                    <h3 className="text-[clamp(1.15rem,1.5vw,1.5rem)] font-medium leading-snug">
                      {x.t}
                    </h3>
                    <p className="mt-2 max-w-[420px] text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-white/85">
                      {x.b}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
