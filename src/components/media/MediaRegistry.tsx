"use client";

import dynamic from "next/dynamic";
import type { MediaKind } from "@/types/folio";
import type { MediaViewerProps } from "./types";
import { ImageViewer } from "./ImageViewer";
import { EmbedViewer } from "./EmbedViewer";
import { LinkCardViewer } from "./LinkCardViewer";
import { FileDownloadViewer } from "./FileDownloadViewer";
import {
  AudioLines,
  Box,
  Code2,
  FileDown,
  FileText,
  Globe,
  ImageIcon,
  Play,
  Sparkles,
  Tv,
} from "lucide-react";

// Lazy-load heavier interactive viewers so public portfolios & case studies stay fast
const VideoViewer = dynamic(
  () => import("./VideoViewer").then((m) => m.VideoViewer),
  { ssr: false }
);
const AudioViewer = dynamic(
  () => import("./AudioViewer").then((m) => m.AudioViewer),
  { ssr: false }
);
const PdfViewer = dynamic(
  () => import("./PdfViewer").then((m) => m.PdfViewer),
  { ssr: false }
);
const Model3DViewer = dynamic(
  () => import("./Model3DViewer").then((m) => m.Model3DViewer),
  { ssr: false }
);
const LottieViewer = dynamic(
  () => import("./LottieViewer").then((m) => m.LottieViewer),
  { ssr: false }
);
const CodeViewer = dynamic(
  () => import("./CodeViewer").then((m) => m.CodeViewer),
  { ssr: false }
);

/**
 * Unified Media Viewer Registry keyed by MediaKind.
 */
export const MEDIA_VIEWER_REGISTRY: Record<
  MediaKind,
  React.ComponentType<MediaViewerProps>
> = {
  image: ImageViewer,
  video: VideoViewer,
  audio: AudioViewer,
  pdf: PdfViewer,
  model3d: Model3DViewer,
  lottie: LottieViewer,
  embed: EmbedViewer,
  code: CodeViewer,
  link: LinkCardViewer,
  file: FileDownloadViewer,
};

export function MediaViewer(props: MediaViewerProps) {
  const kind: MediaKind = (props.item.kind || props.item.type || "image") as MediaKind;
  const Component = MEDIA_VIEWER_REGISTRY[kind] ?? LinkCardViewer;
  return <Component {...props} />;
}

const BADGE_META: Record<
  MediaKind,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  image: { label: "Image", icon: ImageIcon },
  video: { label: "Video", icon: Play },
  audio: { label: "Audio", icon: AudioLines },
  pdf: { label: "PDF", icon: FileText },
  model3d: { label: "3D", icon: Box },
  lottie: { label: "Lottie", icon: Sparkles },
  embed: { label: "Embed", icon: Tv },
  code: { label: "Code", icon: Code2 },
  link: { label: "Link", icon: Globe },
  file: { label: "File", icon: FileDown },
};

/**
 * Small crisp Studio Block kind badge rendered on mixed-media gallery thumbnails.
 */
export function MediaKindBadge({
  kind,
  labelOverride,
  className = "",
}: {
  kind: MediaKind;
  labelOverride?: string;
  className?: string;
}) {
  const meta = BADGE_META[kind] ?? BADGE_META.file;
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border-2 border-ink bg-surface px-2.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap text-ink shadow-[2px_2px_0_#0A0A0A] ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{labelOverride || meta.label}</span>
    </span>
  );
}
