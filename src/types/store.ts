import type { Timestamp } from 'firebase/firestore';

export const APP_CATEGORIES = [
  'Developer Tools',
  'Security',
  'Productivity',
  'Utilities',
] as const;

export type AppCategory = (typeof APP_CATEGORIES)[number];

export const STORE_CONSTRAINTS = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  VERSION_MIN: 1,
  VERSION_MAX: 24,
  VERSION_PATTERN: /^[a-zA-Z0-9._-]+$/,
  SUMMARY_MIN: 4,
  SUMMARY_MAX: 180,
  DESCRIPTION_MIN: 4,
  DESCRIPTION_MAX: 2000,
  FILENAME_MAX: 120,
  MIME_MAX: 100,
  MAX_FILE_BYTES: 524288, // 512 KiB
  MAX_BASE64_LENGTH: 720000,
  AUTHOR_NAME_MAX: 60,
  NOTE_MAX: 240,
} as const;

export interface FirestoreAppListing {
  id: string;
  name: string;
  version: string;
  category: AppCategory;
  summary: string;
  description: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  authorId: string;
  authorName: string;
  downloadCount: number;
  status: 'published';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreAppItem {
  id: string;
  name: string;
  version: string;
  category: AppCategory;
  summary: string;
  description: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  authorId: string;
  authorName: string;
  downloadCount: number;
  createdAtMs: number;
  source: 'curated' | 'community';
  imageUrl?: string;
  bundleContent?: string;
}

export interface VaultFileRecord {
  id: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  base64Data: string;
  note: string;
  createdAtMs: number;
}
