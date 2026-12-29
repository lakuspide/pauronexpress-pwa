import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import {
  MAX_PHOTO_DIMENSION,
  PhotoCompressionService,
  computeTargetDimensions,
  isAcceptedImageFile,
} from './photo-compression.service';

describe('PhotoCompressionService helpers', () => {
  it('caps the longest side at 1280 px and never upscales', () => {
    expect(MAX_PHOTO_DIMENSION).toBe(1280);
    expect(computeTargetDimensions(2560, 1440)).toEqual({ width: 1280, height: 720 });
    expect(computeTargetDimensions(1000, 3000)).toEqual({ width: 427, height: 1280 });
    expect(computeTargetDimensions(800, 600)).toEqual({ width: 800, height: 600 });
    expect(computeTargetDimensions(0, 600)).toEqual({ width: 0, height: 0 });
  });

  it('accepts images only and rejects videos on the web form', async () => {
    const jpg = new File(['x'], 'salon.jpg', { type: 'image/jpeg' });
    const mp4 = new File(['x'], 'clip.mp4', { type: 'video/mp4' });
    expect(isAcceptedImageFile(jpg)).toBe(true);
    expect(isAcceptedImageFile(mp4)).toBe(false);

    const service = TestBed.inject(PhotoCompressionService);
    await expect(service.compress(mp4)).rejects.toThrow('UNSUPPORTED_MEDIA_TYPE');
  });
});
