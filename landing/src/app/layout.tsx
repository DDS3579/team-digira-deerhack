import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

const inter = Inter_Tight({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Alaichi - Cardamom drying, made visible",
  description:
    "A kiln-side temperature monitor and batch record for cardamom drying. A working prototype, not a certified system.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#f4f4f2] text-[#161616]">
        <div className={`${inter.className} relative min-h-screen w-full overflow-x-hidden bg-[#f4f4f2] text-[#161616]`}>
          {children}
        </div>
      </body>
    </html>
  );
}
