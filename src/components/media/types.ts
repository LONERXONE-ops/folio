import type { ProjectMedia } from "@/types/folio";

export interface MediaPalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
}

export interface MediaViewerProps {
  item: ProjectMedia;
  projectTitle?: string;
  palette: MediaPalette;
  accent: string;
  accentInk: string;
  cardStyle: React.CSSProperties;
  inLightbox?: boolean;
  onOpenLightbox?: () => void;
}
