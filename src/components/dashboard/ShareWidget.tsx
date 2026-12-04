"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Check, Copy, Mail, QrCode, Share2 } from "lucide-react";

interface ShareWidgetProps {
  username: string;
  displayName: string;
  siteUrl: string;
}

export function ShareWidget({ username, displayName, siteUrl }: ShareWidgetProps) {
  const url = `${siteUrl}/${username}`;
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function handleToggleQr() {
    if (qrUrl) {
      setQrUrl(null);
      return;
    }
    const data = await QRCode.toDataURL(url, {
      width: 220,
      margin: 2,
      color: { dark: "#0A0A0A", light: "#F5F5F2" },
    });
    setQrUrl(data);
  }

  const mailtoShare = `mailto:?subject=${encodeURIComponent(
    `${displayName}'s Portfolio`
  )}&body=${encodeURIComponent(`Take a look at ${displayName}'s work: ${url}`)}`;

  return (
    <Card compact className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-extrabold text-ink">
          Share your Folio
        </h2>
        <Share2 className="h-4 w-4 text-ink" />
      </div>

      <div className="flex items-center gap-2 rounded-[14px] border-2 border-ink bg-white p-2">
        <span className="flex-1 truncate px-2 font-mono text-xs text-ink">
          {url}
        </span>
        <Button variant="accent" size="sm" onClick={handleCopy}>
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={handleToggleQr}>
          <QrCode className="h-3.5 w-3.5" />
          {qrUrl ? "Hide QR" : "QR Code"}
        </Button>
        <a href={mailtoShare}>
          <Button variant="secondary" size="sm">
            <Mail className="h-3.5 w-3.5" />
            Email link
          </Button>
        </a>
        <a
          href={`/api/og/${encodeURIComponent(username)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button variant="ghost" size="sm">
            Preview OG card
          </Button>
        </a>
      </div>

      {qrUrl && (
        <div className="flex flex-col items-center pt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrUrl}
            alt={`QR code for ${url}`}
            className="h-40 w-40 rounded-xl border-2 border-ink"
          />
          <a
            href={qrUrl}
            download={`${username}-folio-qr.png`}
            className="mt-2 text-xs font-bold underline underline-offset-4 text-ink"
          >
            Download QR PNG
          </a>
        </div>
      )}
    </Card>
  );
}
