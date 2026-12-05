const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

const does = [
  "Logs kiln-side DS18B20 temperature and valid DHT22 air humidity at a cooler point.",
  "Alerts locally with a buzzer and LEDs, even when Wi-Fi is unavailable.",
  "Flags process deviations and missing evidence with a deterministic advisory copilot.",
  "Records batch weights, handheld moisture-meter anchors, inspections, and lab references.",
  "Generates a printable batch passport with provenance, gaps, and explicit assumptions.",
];

const doesNot = [
  "It is not a certified kiln controller, food-safety test, or export certificate.",
  "It does not measure moisture inside cardamom pods; DHT22 RH is air humidity only.",
  "It does not detect volatile oil, PAHs, aflatoxin, or pesticide residues.",
  "It does not automatically control fire, fuel, airflow, dampers, or motors.",
  "Demo temperature bands require local practitioner validation for each dryer.",
  "It has not yet been field-validated; the current build is a bench prototype.",
];

export function Limits() {
  return (
    <section id="limits" className={`${main} scroll-mt-24 py-14 md:py-20 lg:py-28`}>
      <div className="text-center">
        <h2 className="text-[clamp(2.1rem,3.6vw,4.5rem)] font-normal leading-[1.05] tracking-[-0.035em] text-[#161616]">
          What Alaichi Is, and Is Not
        </h2>
      </div>

      <div className="mx-auto mt-14 grid max-w-[1200px] gap-10 md:grid-cols-2 md:gap-0">
        <div className="px-0 md:border-r md:border-[#e4e4e0] md:px-10">
          <h3 className="mb-2 text-[18px] font-medium text-[#161616]">What it does</h3>
          <div>
            {does.map((t) => (
              <p
                key={t}
                className="border-b border-[#e4e4e0] py-4 text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a]"
              >
                {t}
              </p>
            ))}
          </div>
        </div>

        <div className="px-0 md:px-10">
          <h3 className="mb-2 text-[18px] font-medium text-[#161616]">What it does not do</h3>
          <div>
            {doesNot.map((t) => (
              <p
                key={t}
                className="border-b border-[#e4e4e0] py-4 text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a]"
              >
                {t}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
