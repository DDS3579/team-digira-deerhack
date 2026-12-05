import { Pic } from "./Pic";

const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

const cards = [
  {
    t: "Made for the Kiln",
    b: "A probe at the kiln and a humidity sensor at a cooler point.",
    img: "05-card-kiln.webp",
    alt: "Traditional cardamom drying kiln in a Nepali hill village",
    dark: false,
  },
  {
    t: "Alerts Without Wi-Fi",
    b: "Buzzer and LEDs run on the device itself, even if the laptop is off.",
    img: "06-card-bench.webp",
    alt: "ESP32 prototype on a workbench with LEDs, buzzer and a temperature probe",
    dark: true,
  },
  {
    t: "Honest Estimates",
    b: "Weight is measured. Moisture is estimated and always labelled that way.",
    img: "07-card-meter.webp",
    alt: "Handheld moisture meter pressed into dried cardamom pods",
    dark: false,
  },
];

export function About() {
  return (
    <section id="problem" className={`${main} scroll-mt-24 py-14 md:py-20 lg:py-28`}>
      <div className="grid grid-cols-1 gap-10 lg:min-h-[640px] lg:grid-cols-12 lg:items-stretch 2xl:min-h-[760px]">
        <div className="flex flex-col justify-between gap-8 lg:col-span-5">
          <div>
            <h2 className="text-[clamp(2.1rem,3.6vw,4.5rem)] font-normal leading-[1.05] tracking-[-0.035em] text-[#161616]">
              Built for{" "}
              <span className="inline-block h-12 w-16 overflow-hidden rounded-[14px] align-middle sm:h-16 sm:w-20">
                <Pic
                  src="02-inline-pods.webp"
                  alt="Fresh green large cardamom pods on a leaf"
                  w={160}
                  h={128}
                  className="h-full w-full"
                />
              </span>{" "}
              Cardamom
              <br />
              Drying
            </h2>
          </div>

          <p className="max-w-[440px] text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a]">
            Nepal is one of the world&apos;s leading origins for large black cardamom, yet curing
            still varies from batch to batch. Heat, airflow, smoke, and dryer design all interact—a
            single probe cannot measure the whole bed. Alaichi helps operators log local
            conditions, spot deviations early, and build a traceable batch record.
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          {cards.map((c) => (
            <div
              key={c.t}
              className={`flex min-h-[160px] flex-1 items-stretch justify-between gap-5 rounded-[24px] p-5 ${
                c.dark ? "bg-[#2e3b14] text-white" : "bg-[#efefec] text-[#161616]"
              }`}
            >
              <div className="flex-1">
                <h3 className="text-[clamp(1.15rem,1.5vw,1.5rem)] font-medium leading-snug">
                  {c.t}
                </h3>
                <p
                  className={`mt-2 max-w-[420px] text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed ${
                    c.dark ? "text-white/80" : "text-[#6f6f6a]"
                  }`}
                >
                  {c.b}
                </p>
              </div>
              <div className="relative w-[42%] shrink-0 overflow-hidden rounded-[18px]">
                <Pic src={c.img} alt={c.alt} fill sizes="(min-width: 1024px) 420px, 42vw" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
