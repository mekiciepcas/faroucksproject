import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { v4 as uuid } from 'uuid';

import { PERF } from '@alumni/config/constants';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3 = new S3Client({
    region: process.env.S3_REGION ?? 'eu-west-1',
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY ?? '',
      secretAccessKey: process.env.S3_SECRET_KEY ?? '',
    },
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  });

  private readonly bucket = process.env.S3_BUCKET ?? 'alumni-2ie';
  private readonly publicUrl = process.env.S3_PUBLIC_URL ?? '';

  /**
   * Compress to FSD §5.2 budget: profile photos max 200KB.
   */
  async uploadProfilePhoto(buffer: Buffer, mimetype: string, userId: string): Promise<string> {
    const key = `profiles/${userId}/${uuid()}.jpg`;

    const compressed = await this.compressImage(buffer, PERF.profilePhotoMaxBytes);
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: compressed,
        ContentType: 'image/jpeg',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    return `${this.publicUrl}/${key}`;
  }

  async uploadCover(buffer: Buffer, mimetype: string, prefix: string): Promise<string> {
    const key = `${prefix}/${uuid()}.jpg`;
    const compressed = await this.compressImage(buffer, PERF.postImageMaxBytes);
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: compressed,
        ContentType: 'image/jpeg',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    return `${this.publicUrl}/${key}`;
  }

  async uploadReceipt(pdf: Buffer, paymentId: string): Promise<string> {
    const key = `receipts/${paymentId}.pdf`;
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: pdf,
        ContentType: 'application/pdf',
        CacheControl: 'private, max-age=0',
      }),
    );
    return `${this.publicUrl}/${key}`;
  }

  /**
   * Iteratively reduce JPEG quality until under the budget. Targets max 1024px on the long edge.
   */
  private async compressImage(input: Buffer, maxBytes: number): Promise<Buffer> {
    let quality = 85;
    let img = sharp(input).rotate().resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true });
    let out = await img.jpeg({ quality }).toBuffer();
    while (out.byteLength > maxBytes && quality > 35) {
      quality -= 10;
      out = await sharp(input)
        .rotate()
        .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality })
        .toBuffer();
    }
    return out;
  }
}
