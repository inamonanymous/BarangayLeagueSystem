import { AxiosError } from 'axios'

export interface ApiErrorResponse {
  message?: string
  errors?: Record<string, string[]>
}

export function isConflictError(error: unknown): boolean {
  return error instanceof AxiosError && error.response?.status === 409
}

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
  options: { validationErrors?: boolean; useErrorMessage?: boolean } = {},
): string {
  if (error instanceof AxiosError) {
    const response = error.response?.data as ApiErrorResponse | undefined
    const validationMessage = options.validationErrors && response?.errors
      ? Object.values(response.errors).flat()[0]
      : undefined
    return validationMessage ?? response?.message ?? fallback
  }
  return options.useErrorMessage && error instanceof Error ? error.message : fallback
}
