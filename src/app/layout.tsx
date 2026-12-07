import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Inter,
  JetBrains_Mono,
  Newsreader,
  Playfair_Display,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import { getSiteUrl } from "@/lib/utils";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { ConfirmDialogProvider } from "@/components/ui/ConfirmDialog";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const space = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
  weight: ["500", "600", "700"],
});

const serif = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const classic = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-classic",
  display: "swap",
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Folio — The best place to show your freelance work",
    template: "%s | Folio",
  },
  description:
    "Build a standout freelance portfolio in minutes. Crisp Studio Block design, email-first buyer contact, optional public view counts, and an MCP server for your AI assistant.",
  openGraph: {
    title: "Folio — The best place to show your freelance work",
    description:
      "Show your freelance work with one confident link, email-first buyer contact, and a built-in MCP server.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Folio — The best place to show your freelance work",
    description:
      "Show your freelance work with one confident link, email-first buyer contact, and a built-in MCP server.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${inter.variable} ${space.variable} ${serif.variable} ${mono.variable} ${classic.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink antialiased selection:bg-accent selection:text-accent-ink">
        <ToastProvider>
          <ConfirmDialogProvider>{children}</ConfirmDialogProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
