import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../validation.js';

export function requireServiceKey(expected: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const supplied = req.header('x-service-key') ?? '';
    const expectedBuffer = Buffer.from(expected);
    const suppliedBuffer = Buffer.from(supplied);
    if (
      suppliedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(suppliedBuffer, expectedBuffer)
    ) {
      next(new HttpError(401, 'UNAUTHORIZED', 'Ontbrekende of ongeldige service-sleutel.'));
      return;
    }
    next();
  };
}
