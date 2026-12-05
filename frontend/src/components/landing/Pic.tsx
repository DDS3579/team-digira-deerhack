import Image from "next/image";

const skip = new Set<string>();

type Props = {
  src: string;
  alt: string;
  w?: number;
  h?: number;
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function Pic({ src, alt, w, h, fill, sizes, priority, className = "" }: Props) {
  if (skip.has(src)) {
    const bg = src === "16-cta-hills.webp" ? "bg-[#2e3b14]" : "bg-[#dcdcd8]";
    const lbl = src === "16-cta-hills.webp" ? "bg-black/30 text-white/75" : "bg-[#f4f4f2]/85 text-[#6f6f6a]";
    return (
      <div
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={`${fill ? "absolute inset-0" : "relative"} ${bg} ${className}`}
      >
        <span className={`absolute bottom-2 left-2 rounded px-2 py-0.5 text-[12px] ${lbl}`}>
          {src}
        </span>
      </div>
    );
  }

  const path = `/images/landing/${src}`;

  if (fill) {
    return (
      <Image
        src={path}
        alt={alt}
        fill
        sizes={sizes || "100vw"}
        priority={priority}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <Image
      src={path}
      alt={alt}
      width={w || 800}
      height={h || 600}
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}
