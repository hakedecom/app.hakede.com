export const INTERNAL_API_UNAVAILABLE = 'INTERNAL_API_UNAVAILABLE';
export const INTERNAL_API_UNAVAILABLE_HEADER = 'x-hakede-internal-api-unavailable';

export function isInternalApiUnavailableError(error: unknown): error is Error {
  return error instanceof Error && error.message === INTERNAL_API_UNAVAILABLE;
}

export function isInternalApiUnavailableResponse(response: Response) {
  return response.headers.get(INTERNAL_API_UNAVAILABLE_HEADER) === '1';
}
