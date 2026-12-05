import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthBoundary, AuthProvider } from "@/components/auth/AuthProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Alaichi — Cardamom Kiln Monitoring",
  description:
    "Kiln-side temperature monitoring and batch decision-support prototype for cardamom drying.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground flex flex-col">
        <TooltipProvider>
          <AuthProvider>
            <AuthBoundary>{children}</AuthBoundary>
          </AuthProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
