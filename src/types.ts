export type DemoLayout =
  | "cover"
  | "agenda"
  | "statement"
  | "materials"
  | "spaces"
  | "principles"
  | "timeline"
  | "closing";

export interface Slide {
  id: string;
  title: string;
  text: string;
  notes: string;
  layout?: DemoLayout;
  html?: string;
}

export interface Presentation {
  id: string;
  title: string;
  filename: string;
  size: number;
  width: number;
  height: number;
  slides: Slide[];
  file?: File;
  isDemo: boolean;
}

export interface ReadingRecord {
  id: string;
  title: string;
  filename: string;
  page: number;
  total: number;
  favorite: boolean;
  updatedAt: number;
  isDemo: boolean;
}

export type ReaderMode = "slides" | "reading";
