import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export const errors: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = error instanceof ZodError ? 400 : Number(error.status) || 500;
  const message =
    error instanceof HttpError
      ? error.message
      : error instanceof ZodError
        ? "Please check the submitted fields."
        : status === 413
          ? "Image exceeds the 5 MB limit."
          : status === 400
            ? "Invalid request body."
            : "The server could not complete this request.";
  res.status(status).json({ error: message });
};
