import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Instrument_Serif } from "next/font/google";

import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://repoviz.app";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RepoViz — See how your repo flows",
    template: "%s · RepoViz",
  },
  description:
    "Interactive, beginner-friendly maps of GitHub repositories with per-file summaries and glowing import wires.",
  applicationName: "RepoViz",
  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "RepoViz",
    title: "RepoViz — See how your repo flows",
    description:
      "Paste a GitHub repo and explore a left-to-right flow graph with plain-English file summaries.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "RepoViz" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RepoViz",
    description: "Interactive flow maps for GitHub repositories.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0c09",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#c0f046",
          colorBackground: "#11130e",
        },
      }}
    >
      <html lang="en">
        <body
          className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} antialiased min-h-screen relative z-[1]`}
        >
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}