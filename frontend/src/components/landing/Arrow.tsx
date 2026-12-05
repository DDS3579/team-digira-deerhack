type ArrowProps = {
  dir: "prev" | "next";
  onClick: () => void;
  disabled?: boolean;
  label: string;
};

export function Arrow({ dir, onClick, disabled, label }: ArrowProps) {
  const tone =
    dir === "prev"
      ? "bg-[#e4e4e0] text-[#161616] hover:bg-[#dcdcd8]"
      : "bg-[#111111] text-white hover:bg-[#2e3b14]";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-base transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e3b14] disabled:cursor-not-allowed disabled:opacity-35 sm:h-10 sm:w-10 ${tone}`}
    >
      {dir === "prev" ? "←" : "→"}
    </button>
  );
}

import { getAppUrl } from "@/lib/app-links";

const dash = getAppUrl("/dashboard");

export function DashLink({
  big,
  href = dash,
  label = "Open Dashboard",
}: {
  big?: boolean;
  href?: string;
  label?: string;
}) {
  const pad = big ? "py-2 pl-6 pr-2 text-[15px] sm:text-[16px]" : "py-1.5 pl-5 pr-1.5 text-[clamp(0.85rem,0.9vw,1.05rem)]";
  const box = big ? "h-10 w-10" : "h-9 w-9";

  return (
    <a
      href={href}
      className={`inline-flex items-center gap-3 rounded-full bg-white font-normal text-[#161616] transition-colors duration-150 hover:bg-[#efefec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2e3b14] ${pad}`}
    >
      <span>{label}</span>
      <span className={`inline-flex items-center justify-center rounded-[10px] bg-[#111111] text-sm text-white ${box}`}>
        ↗
      </span>
    </a>
  );
}
