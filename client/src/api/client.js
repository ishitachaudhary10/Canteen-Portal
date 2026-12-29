import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  // Send and receive the httpOnly auth cookie automatically on every API request.
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Extract a readable error message from the backend's standard { error: { code, message, details } } shape.
export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const apiError = err?.response?.data?.error;
  if (apiError?.details && Array.isArray(apiError.details) && apiError.details.length > 0) {
    return apiError.details.map((d) => d.message).join(' ');
  }
  return apiError?.message || fallback;
}
