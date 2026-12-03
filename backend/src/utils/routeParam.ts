import { AppError } from "./AppError.js";

/** Express 5 route params may be a string or a repeated wildcard. */
export function routeParam(value: string | readonly string[] | undefined, message: string): string {
  const resolved = Array.isArray(value) ? value[0] : value;
  if (!resolved) {
    throw new AppError(message, 400);
  }
  return resolved;
}
