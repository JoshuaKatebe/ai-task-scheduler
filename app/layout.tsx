import type { Metadata } from "next";
import {
  Caveat,
  Geist,
  Geist_Mono,
  Newsreader,
  Young_Serif,
} from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const youngSerif = Young_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-body",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-hand",
});

export const metadata: Metadata = {
  title: "AlignAI | Student Task Alignment & Adaptive Scheduler",
  description:
    "AI-based personal task alignment and adaptive daily scheduling system powered by Next.js, NeonDB, and Amazon Bedrock.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${youngSerif.variable} ${newsreader.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F1E9D3] text-[#1E2B4A]">
        {children}
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
