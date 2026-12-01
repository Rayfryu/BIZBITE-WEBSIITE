import type { Request, Response } from 'express';
import { createAuthApp } from '../server/authApp';

const app = createAuthApp();

export default function handler(req: Request, res: Response) {
  return app(req, res);
}
