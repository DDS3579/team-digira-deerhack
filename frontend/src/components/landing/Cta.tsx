import { getAppUrl } from "@/lib/app-links";
import { DashLink } from "./Arrow";
import { Pic } from "./Pic";

const wide = "w-full px-3 sm:px-4 lg:px-5";
const main = "w-full px-4 sm:px-6 lg:px-12";
const dash = getAppUrl("/dashboard");
const loginUrl = getAppUrl("/login");
const signupUrl = getAppUrl("/signup");
const navLink = "transition-opacity duration-150 hover:opacity-60";

export function Cta() {
  return (
    <footer className={wide}>
      <div className="relative h-[78svh] min-h-[540px] max-h-[900px] w-full overflow-hidden rounded-[24px]">
        <div className="absolute inset-0">
          <Pic
            src="16-cta-hills.webp"
            alt="Layered green hills at the edge of evening with light mist"
            fill
            sizes="100vw"
          />
        </div>
        <div className="absolute inset-0 bg-black/25" />

        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-6 px-6 text-center text-white lg:gap-8">
          <h2 className="text-balance text-[clamp(2.5rem,5.5vw,6rem)] font-normal leading-[1.02] tracking-[-0.02em]">
            Ready to Watch
            <br />
            <span className="inline-flex flex-wrap items-center justify-center gap-x-[0.25em] gap-y-[0.15em]">
              <span>Your Batch</span>
              <span className="relative inline-block h-[0.8em] w-[1.1em] overflow-hidden rounded-[0.2em]">
                <Pic src="02-inline-pods.webp" alt="" fill sizes="120px" />
              </span>
              <span>Clearly?</span>
            </span>
          </h2>
          <p className="max-w-[460px] text-balance text-[clamp(0.95rem,1.1vw,1.2rem)] font-normal leading-relaxed text-white">
            Open the prototype dashboard and try the live or simulated batch.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <DashLink big href={signupUrl} label="Get Started" />
            <a
              href={loginUrl}
              className="rounded-full border border-white/40 px-5 py-2.5 text-[15px] text-white transition-colors hover:bg-white/10"
            >
              Sign in
            </a>
          </div>
        </div>
      </div>

      <div className={`${main} mt-6 lg:mt-10`}>
        <div className="grid grid-cols-1 gap-10 py-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="text-[22px] font-medium text-[#161616]">Alaichi</p>
            <p className="mt-3 max-w-[360px] text-[15px] leading-relaxed text-[#6f6f6a]">
              Smart curing intelligence &amp; batch assurance prototype for Nepalese large black cardamom.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-[13px] text-[#6f6f6a]">Navigate</p>
            <div className="mt-3 flex flex-col gap-3 text-[15px] text-[#161616]">
              <a href="#problem" className={navLink}>
                Problem
              </a>
              <a href="#how-it-works" className={navLink}>
                How It Works
              </a>
              <a href="#limits" className={navLink}>
                Limits
              </a>
            </div>
          </div>

          <div className="md:col-span-2">
            <p className="text-[13px] text-[#6f6f6a]">Prototype</p>
            <div className="mt-3 flex flex-col gap-3 text-[15px] text-[#161616]">
              <a href={signupUrl} className={navLink}>
                Get Started
              </a>
              <a href={loginUrl} className={navLink}>
                Sign in
              </a>
              <a href={dash} className={navLink}>
                Dashboard
              </a>
            </div>
          </div>

          <div className="md:col-span-2 md:text-right">
            <p className="text-[13px] text-[#6f6f6a]">Prototype. Not a certified system.</p>
          </div>
        </div>

        <div className="border-t border-[#e4e4e0]" />

        <p className="py-6 pb-10 text-center text-[14px] text-[#6f6f6a]">
          Decision-support record, not a quality certificate.
        </p>
      </div>
    </footer>
  );
}
