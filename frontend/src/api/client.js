/**
 * client.js
 * Axios instance pointed at the proxied /api base, sending cookies with every
 * request. A response interceptor surfaces the API's { success, error } shape.
 */

import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error || error.message || 'Network error';
    return Promise.reject(new Error(message));
  }
);

/** Unwrap a { success, data } envelope, throwing on failure. */
export async function unwrap(promise) {
  const res = await promise;
  if (res.data && res.data.success) return res.data.data;
  throw new Error(res.data?.error || 'Request failed');
}

export default client;
