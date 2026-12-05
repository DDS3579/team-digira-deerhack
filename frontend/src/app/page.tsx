import { About } from "@/components/landing/About";
import { Cta } from "@/components/landing/Cta";
import { Hero } from "@/components/landing/Hero";
import { Limits } from "@/components/landing/Limits";
import { Navbar } from "@/components/landing/Navbar";
import { Platform } from "@/components/landing/Platform";
import { Steps } from "@/components/landing/Steps";
import { Uses } from "@/components/landing/Uses";
import { Workflow } from "@/components/landing/Workflow";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f4f4f2] text-[#161616]">
      <Navbar />
      <Hero />
      <About />
      <Platform />
      <Steps />
      <Workflow />
      <Uses />
      <Limits />
      <Cta />
    </main>
  );
}
