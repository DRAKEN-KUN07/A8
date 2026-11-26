import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim() || '/api';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(error) {
  if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
    return null;
  }

  const responseData = error?.response?.data;
  if (responseData) {
    if (Array.isArray(responseData.errors) && responseData.errors.length > 0) {
      return responseData.errors.map((item) => item.message).join(' • ');
    }
    if (responseData.message) {
      return responseData.message;
    }
  }

  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. The server may be waking up—please try again.';
  }

  if (error?.message === 'Network Error' || !error?.response) {
    return 'Unable to connect to the backend server. Please verify the API is running.';
  }

  return error?.message || 'An unexpected error occurred.';
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalizedMessage = extractErrorMessage(error);
    if (normalizedMessage) {
      error.friendlyMessage = normalizedMessage;
    }
    return Promise.reject(error);
  }
);
