const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

const does = [
  "Monitors kiln-side temperature and humidity.",
  "Alerts locally with a buzzer and LEDs, even without Wi-Fi.",
  "Records batch weights and calculates weight remaining.",
  "Estimates moisture and labels it clearly as an estimate.",
  "Prints a batch card with the batch conditions.",
];

const doesNot = [
  "It is not a certified kiln controller or a quality certificate.",
  "It does not measure moisture inside the pods.",
  "It does not detect aflatoxin or other contaminants.",
  "It does not control fire, airflow or any motor.",
  "Temperature bands are proposed and need confirmation with local practitioners.",
  "It has not yet been field-validated; the current demo is a bench prototype.",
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
