import axios from "axios";

// Get backend URL - priority: env var > runtime config > current origin
const getBackendUrl = () => {
  // First check environment variable (works in development and if set at build time)
  if (process.env.REACT_APP_BACKEND_URL) {
    return process.env.REACT_APP_BACKEND_URL;
  }
  // Then check runtime config (works in production)
  if (window.__RUNTIME_CONFIG__?.BACKEND_URL) {
    return window.__RUNTIME_CONFIG__.BACKEND_URL;
  }
  // Fallback to current origin (same-origin API calls)
  return window.location.origin;
};

const BACKEND_URL = getBackendUrl();
const TOKEN_STORAGE_KEY = "export-edge-token";

// Log the backend URL for debugging
console.log('Altus Connect API URL:', BACKEND_URL);

export const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  timeout: 120000, // 2 minute timeout for LLM calls
});

export const authStorage = {
  tokenKey: TOKEN_STORAGE_KEY,
  getToken: () => localStorage.getItem(TOKEN_STORAGE_KEY),
  setToken: (token) => localStorage.setItem(TOKEN_STORAGE_KEY, token),
  clearToken: () => localStorage.removeItem(TOKEN_STORAGE_KEY),
};

api.interceptors.request.use((config) => {
  const token = authStorage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log error details for debugging
    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data
    });
    return Promise.reject(error);
  }
);
