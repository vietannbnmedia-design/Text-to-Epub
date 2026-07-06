/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Chapter {
  id: string;
  title: string;
  content: string; // paragraphs separated by newlines
  wordCount: number;
}

export interface EbookMetadata {
  title: string;
  author: string;
  description: string;
  genre: string;
  publisher: string;
  language: string;
  coverImage: string | null; // data URL or base64
  uuid: string;
}

export type FontFamily = "Bookerly" | "Georgia" | "Palatino" | "Arial" | "Helvetica" | "System";

export interface EbookStyles {
  fontFamily: FontFamily;
  fontSize: "sm" | "md" | "lg" | "xl";
  lineHeight: "tight" | "normal" | "relaxed" | "loose";
  textAlign: "left" | "justify";
  paragraphIndent: boolean; // First line indent like a printed book
  paragraphSpacing: "none" | "small" | "medium"; // Spacing between paragraphs
  marginSize: "none" | "small" | "medium" | "large";
}

export const FONT_FAMILY_MAP: Record<FontFamily, string> = {
  Bookerly: '"Bookerly", "Georgia", "Palatino", serif',
  Georgia: 'Georgia, "Palatino", serif',
  Palatino: '"Palatino Linotype", Palatino, Georgia, serif',
  Arial: 'Arial, sans-serif',
  Helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  System: 'system-ui, -apple-system, sans-serif',
};

export const FONT_SIZE_MAP = {
  sm: "14px",
  md: "16px",
  lg: "18px",
  xl: "20px",
};

export const LINE_HEIGHT_MAP = {
  tight: "1.3",
  normal: "1.5",
  relaxed: "1.7",
  loose: "1.9",
};

export const MARGIN_MAP = {
  none: "2%",
  small: "5%",
  medium: "8%",
  large: "12%",
};
