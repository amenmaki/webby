import { STORE_CONSTRAINTS } from '../types/store';

export interface EncodedFileResult {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  base64Data: string;
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function stringToBase64(text: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(text);
  return arrayBufferToBase64(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}

export async function readFileForCloud(file: File): Promise<EncodedFileResult> {
  if (file.size === 0) {
    throw new Error('Selected file is empty. Please choose a non-empty package or file.');
  }
  if (file.size > STORE_CONSTRAINTS.MAX_FILE_BYTES) {
    throw new Error(
      `File exceeds the 512 KB cloud package limit (${formatBytes(file.size)} selected).`
    );
  }

  const buffer = await file.arrayBuffer();
  const [sha256, base64Data] = await Promise.all([
    computeSha256Hex(buffer),
    Promise.resolve(arrayBufferToBase64(buffer)),
  ]);

  if (base64Data.length > STORE_CONSTRAINTS.MAX_BASE64_LENGTH) {
    throw new Error('Encoded file payload exceeds the cloud storage document limit.');
  }

  const cleanName = file.name.trim().slice(0, STORE_CONSTRAINTS.FILENAME_MAX) || 'package.bin';
  const cleanMime =
    (file.type && file.type.trim().slice(0, STORE_CONSTRAINTS.MIME_MAX)) ||
    'application/octet-stream';

  return {
    fileName: cleanName,
    mimeType: cleanMime,
    sizeBytes: file.size,
    sha256,
    base64Data,
  };
}

export function triggerBase64Download(
  base64Data: string,
  fileName: string,
  mimeType: string
): void {
  const bytes = base64ToUint8Array(base64Data);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: mimeType || 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function generateSafeId(prefix: string): string {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${Date.now()}_${hex}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
