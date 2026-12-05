import { Pic } from "./Pic";

export function Hero() {
  return (
    <section id="top" className="w-full py-0">
      <div className="relative h-[100svh] min-h-[600px] overflow-hidden rounded-b-[24px]">
        <Pic
          src="01-hero-hills.webp"
          alt="Green terraced hills in eastern Nepal with cardamom plants under shade trees in morning mist"
          fill
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/25" />

        <div className="absolute left-1/2 top-[44%] z-10 w-full max-w-[90%] -translate-x-1/2 -translate-y-1/2 text-center">
          <h1 className="text-[clamp(3.25rem,7.5vw,10rem)] font-normal leading-[0.92] tracking-[-0.035em] text-white">
            Cardamom Drying
            <br />
            Made Visible
          </h1>
        </div>

        <p className="absolute inset-x-0 bottom-10 z-10 mx-auto max-w-[560px] px-4 text-center text-[clamp(1rem,1.15vw,1.25rem)] font-normal leading-snug text-white">
          Smart Curing Intelligence &amp; Batch Assurance for Nepalese large black cardamom. A working prototype.
        </p>
      </div>
    </section>
  );
}
