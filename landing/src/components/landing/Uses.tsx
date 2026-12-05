"use client";

import { useState, type KeyboardEvent, type TouchEvent } from "react";
import { Arrow } from "./Arrow";
import { Pic } from "./Pic";

const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

const list = [
  {
    t: "Large Cardamom Kilns",
    b: "Kiln-side monitoring where temperature is managed by hand over many hours.",
    img: "15-use-kiln-interior.webp",
    alt: "Bamboo trays of cardamom above a warm flue inside a drying room",
  },
  {
    t: "Small Drying Rooms",
    b: "A low-cost way to watch temperature and keep a simple batch record.",
    img: "05-card-kiln.webp",
    alt: "Traditional cardamom drying kiln in a Nepali hill village",
  },
  {
    t: "Moisture Check-Ins",
    b: "Pair weight records with a handheld moisture meter reading for a better estimate.",
    img: "07-card-meter.webp",
    alt: "Handheld moisture meter pressed into dried cardamom pods",
  },
];

export function Uses() {
  const [a, setA] = useState(0);
  const [tx, setTx] = useState<number | null>(null);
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
      aria-roledescription="carousel"
      aria-label="Intended Use cases"
      onKeyDown={onKey}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className={`${main} py-14 md:py-20 lg:py-28`}
    >
      <div className="mb-12 text-center">
        <h2 className="text-[clamp(2.1rem,3.6vw,4.5rem)] font-normal leading-[1.05] tracking-[-0.035em] text-[#161616]">
          Built for Real Drying Rooms
        </h2>
      </div>

      <div className="mx-auto max-w-[1200px] border-y border-[#e4e4e0] py-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
          <div className="w-full flex-1 overflow-hidden">
            <div
              className="flex transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${a * 100}%)` }}
            >
              {list.map((x) => (
                <div
                  key={x.t}
                  className="flex w-full shrink-0 flex-col items-center gap-6 sm:flex-row sm:gap-8"
                >
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[16px] sm:aspect-[4/5] sm:w-[200px]">
                    <Pic src={x.img} alt={x.alt} fill sizes="(min-width: 640px) 200px, 100vw" />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h3 className="text-[clamp(1.15rem,1.5vw,1.5rem)] font-medium text-[#161616]">
                      {x.t}
                    </h3>
                    <p className="mt-2 max-w-[420px] text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a]">
                      {x.b}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <span className="text-[13px] text-[#6f6f6a]">
              0{a + 1} / 0{list.length}
            </span>
            <div className="flex gap-2">
              <Arrow dir="prev" onClick={pv} disabled={a === 0} label="Previous use case" />
              <Arrow
                dir="next"
                onClick={nx}
                disabled={a === list.length - 1}
                label="Next use case"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
