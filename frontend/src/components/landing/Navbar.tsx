"use client";

import { useState } from "react";
import { getAppUrl } from "@/lib/app-links";
import { DashLink } from "./Arrow";

const link = "transition-colors duration-150 hover:text-[#6f6f6a]";
const divLine = "h-4 w-px bg-[#161616]/15";
const loginUrl = getAppUrl("/login");
const signupUrl = getAppUrl("/signup");

export function Navbar() {
  const [m, setM] = useState(false);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 px-4 sm:top-4 sm:px-6 lg:px-8">
      <div className="pointer-events-auto relative mx-auto flex w-full items-center justify-between rounded-full border border-[#161616]/10 bg-[#f4f4f2]/75 py-1.5 pl-4 pr-1.5 backdrop-blur-md sm:pl-6">
        <button
          type="button"
          onClick={() => setM((v) => !v)}
          aria-expanded={m}
          className="cursor-pointer py-1.5 text-[14px] text-[#161616] transition-colors duration-150 hover:text-[#6f6f6a] sm:hidden"
        >
          {m ? "Close" : "Menu"}
        </button>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-4 text-[clamp(0.85rem,0.9vw,1rem)] text-[#161616] sm:flex"
        >
          <a href="#problem" className={link}>
            Problem
          </a>
          <span aria-hidden="true" className={divLine} />
          <a href="#how-it-works" className={link}>
            How It Works
          </a>
          <span aria-hidden="true" className={divLine} />
          <a href="#limits" className={link}>
            Limits
          </a>
        </nav>

        <a
          href="#top"
          className="text-[clamp(1.1rem,1.3vw,1.35rem)] font-medium tracking-tight text-[#161616] sm:absolute sm:left-1/2 sm:-translate-x-1/2"
        >
          Alaichi
        </a>

        <div className="flex items-center gap-4">
          <a
            href={loginUrl}
            className="hidden text-[clamp(0.85rem,0.9vw,1rem)] text-[#161616] transition-colors duration-150 hover:text-[#6f6f6a] sm:inline-block"
          >
            Sign in
          </a>
          <DashLink href={signupUrl} label="Get Started" />
        </div>
      </div>

      {m && (
        <div className="pointer-events-auto mt-2 flex flex-col gap-3 rounded-[20px] border border-[#161616]/10 bg-[#f4f4f2]/95 p-5 text-[15px] text-[#161616] backdrop-blur-md sm:hidden">
          <a href="#problem" onClick={() => setM(false)} className={link}>
            Problem
          </a>
          <a href="#how-it-works" onClick={() => setM(false)} className={link}>
            How It Works
          </a>
          <a href="#limits" onClick={() => setM(false)} className={link}>
            Limits
          </a>
          <a href={loginUrl} onClick={() => setM(false)} className={link}>
            Sign in
          </a>
          <a href={signupUrl} onClick={() => setM(false)} className={link}>
            Get Started ↗
          </a>
        </div>
      )}
    </header>
  );
}
