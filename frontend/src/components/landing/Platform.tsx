import { Pic } from "./Pic";

const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

export function Platform() {
  return (
    <section className="w-full bg-[#f0f0ed]">
      <div className={`${main} py-14 md:py-20 lg:py-28`}>
        <div className="grid grid-cols-1 gap-10 lg:min-h-[720px] lg:grid-cols-12 lg:items-stretch 2xl:min-h-[820px]">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] lg:col-span-5 lg:aspect-auto lg:h-full">
            <Pic
              src="08-platform-path.webp"
              alt="Earthen footpath winding through a misty cardamom plantation"
              fill
              sizes="(min-width: 1024px) 42vw, 100vw"
            />
          </div>

          <div className="flex flex-col justify-between gap-10 lg:col-span-7">
            <div>
              <h2 className="text-[clamp(2.1rem,3.6vw,4.5rem)] font-normal leading-[1.05] tracking-[-0.035em] text-[#161616]">
                See the Whole Batch
                <br />
                in One Place
              </h2>
            </div>

            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-[clamp(1.15rem,1.5vw,1.5rem)] font-medium text-[#161616]">
                  Dashboard &amp; Process Copilot
                </h3>
                <p className="mt-2 max-w-[440px] text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a]">
                  Live DS18B20 temperature, valid DHT22 humidity, configured process profile bands,
                  data-gap tracking, deterministic advisory checks, weights, and moisture-meter
                  anchors—with LIVE, SIMULATION, MEASURED, and ESTIMATED always labelled.
                </p>
              </div>
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[20px] sm:w-[42%]">
                <Pic
                  src="09-platform-desk.webp"
                  alt="Laptop and ESP32 board on a table in a rustic drying room"
                  fill
                  sizes="(min-width: 640px) 28vw, 100vw"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
