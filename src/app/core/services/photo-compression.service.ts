import { Injectable } from '@angular/core';

export const MAX_PHOTO_DIMENSION = 1280;
const WEBP_QUALITY = 0.82;
const JPEG_QUALITY = 0.82;

export interface CompressedPhoto {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  readonly mimeType: 'image/webp' | 'image/jpeg';
}

export function isAcceptedImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

/** Scales down preserving aspect ratio; never upscales past MAX_PHOTO_DIMENSION. */
export function computeTargetDimensions(
  width: number,
  height: number,
  maxDimension = MAX_PHOTO_DIMENSION
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const longest = Math.max(width, height);
  if (longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const ratio = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    } catch {
      resolve(null);
    }
  });
}

async function loadBitmap(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement below
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Image decode failed'));
      element.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Client-side photo compression: max 1280 px longest side, lightweight WebP
 * with JPEG fallback. Videos are rejected before reaching this service.
 */
@Injectable({ providedIn: 'root' })
export class PhotoCompressionService {
  async compress(file: File): Promise<CompressedPhoto> {
    if (!isAcceptedImageFile(file)) {
      throw new Error('UNSUPPORTED_MEDIA_TYPE');
    }
    const bitmap = await loadBitmap(file);
    try {
      const target = computeTargetDimensions(bitmap.width, bitmap.height, MAX_PHOTO_DIMENSION);
      if (target.width === 0 || target.height === 0) {
        throw new Error('INVALID_IMAGE_DIMENSIONS');
      }
      const canvas = document.createElement('canvas');
      canvas.width = target.width;
      canvas.height = target.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
      ctx.drawImage(bitmap.source, 0, 0, target.width, target.height);

      let blob = await canvasToBlob(canvas, 'image/webp', WEBP_QUALITY);
      let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
      if (!blob || blob.type !== 'image/webp') {
        blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
        mimeType = 'image/jpeg';
      }
      if (!blob) throw new Error('IMAGE_ENCODE_FAILED');
      return { blob, width: target.width, height: target.height, mimeType };
    } finally {
      bitmap.cleanup();
    }
  }
}
