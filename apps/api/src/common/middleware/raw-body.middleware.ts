import type { NextFunction, Request, Response } from 'express';

/**
 * Capture raw body for Stripe webhook signature verification.
 */
export function rawBodyMiddleware(req: Request, _res: Response, next: NextFunction) {
  const chunks: Buffer[] = [];
  req.on('data', (chunk: Buffer) => chunks.push(chunk));
  req.on('end', () => {
    (req as Request & { rawBody?: Buffer }).rawBody = Buffer.concat(chunks);
    next();
  });
}
