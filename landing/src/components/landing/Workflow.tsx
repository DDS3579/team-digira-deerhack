const main = "w-full mx-auto px-4 sm:px-6 lg:px-12 2xl:px-16 max-w-[2000px]";

const workflowStages = [
  {
    step: "01",
    title: "Intake",
    detail: "Assign a unique batch ID, origin reference, and initial weight.",
  },
  {
    step: "02",
    title: "Cure",
    detail: "Log DS18B20 temperature, valid DHT22 RH, gaps, and advisory checks.",
  },
  {
    step: "03",
    title: "Cool & Check",
    detail: "Record post-curing weights and handheld moisture-meter anchors.",
  },
  {
    step: "04",
    title: "Inspect",
    detail: "Log visual capsule observations, defects, and extraneous matter.",
  },
  {
    step: "05",
    title: "Record Evidence",
    detail: "Attach external laboratory report references when required by buyers.",
  },
  {
    step: "06",
    title: "Aggregate & Pack",
    detail: "Preserve parent/child lot lineage in the printable batch passport (traceability workflow).",
  },
];

const stakeholders = [
  {
    role: "Farmer & Cooperative",
    benefit:
      "Helps preserve batch identity and share monitoring hardware across smallholders.",
  },
  {
    role: "Dryer Operator",
    benefit:
      "Provides local offline buzzer/LED alerts and transparent advisory checks during long runs.",
  },
  {
    role: "Processor & Trader",
    benefit:
      "Links curing history, weights, and moisture checks across split or merged lots.",
  },
  {
    role: "Exporter & Buyer",
    benefit:
      "Receives an honest, timestamped batch passport showing what was measured and what is missing.",
  },
];

export function Workflow() {
  return (
    <section className="w-full bg-[#efefec]">
      <div className={`${main} py-14 md:py-20 lg:py-28 space-y-16`}>
        <div>
          <div className="max-w-[680px]">
            <h2 className="text-[clamp(2.1rem,3.6vw,4.5rem)] font-normal leading-[1.05] tracking-[-0.035em] text-[#161616]">
              From Curing Room to Batch Passport
            </h2>
            <p className="mt-4 text-[clamp(0.9rem,0.95vw,1.1rem)] leading-relaxed text-[#6f6f6a]">
              The current prototype focuses on curing-stage logging and evidence capture, with
              lot-lineage structure ready for downstream aggregation and packing.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workflowStages.map((stage) => (
              <div
                key={stage.step}
                className="rounded-[20px] border border-[#e0e0da] bg-[#f8f8f6] p-5"
              >
                <span className="font-mono text-xs font-semibold text-[#2e3b14]">
                  {stage.step}
                </span>
                <h3 className="mt-2 text-lg font-medium text-[#161616]">{stage.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6f6f6a]">
                  {stage.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-[#e0e0da] pt-12">
          <h3 className="text-[clamp(1.5rem,2.4vw,2.5rem)] font-normal tracking-[-0.025em] text-[#161616]">
            Who Alaichi Supports
          </h3>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stakeholders.map((item) => (
              <div key={item.role} className="space-y-2">
                <h4 className="text-base font-medium text-[#161616]">{item.role}</h4>
                <p className="text-sm leading-relaxed text-[#6f6f6a]">{item.benefit}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
