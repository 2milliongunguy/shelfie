import type { AppErrorPayload } from "./types";

export type ApiErrorKind = AppErrorPayload["kind"] | "unknown";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly field: string | null;

  constructor(kind: ApiErrorKind, message: string, field: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.field = field;
  }
}

function isAppErrorPayload(value: unknown): value is AppErrorPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    "message" in value &&
    typeof value.message === "string"
  );
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (isAppErrorPayload(error)) {
    const field = error.kind === "invalid" ? error.field : null;
    return new ApiError(error.kind, error.message, field);
  }
  if (typeof error === "string") {
    return new ApiError("unknown", error);
  }
  return new ApiError("unknown", "Something went wrong");
}
