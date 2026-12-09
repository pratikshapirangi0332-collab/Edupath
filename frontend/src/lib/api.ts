import axios from 'axios';
import { API_BASE_URL, TOKEN_KEY, USER_KEY } from '../constants';

export const PHP_API_BASE_URL =
  import.meta.env.VITE_PHP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
  timeout: 15000,
});

export const phpApi = axios.create({
  baseURL: PHP_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
  timeout: 15000,
});

function attachTokenInterceptor(instance: typeof api) {
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && !token.startsWith('demo-local-token')) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        const currentToken = localStorage.getItem(TOKEN_KEY);
        if (currentToken && !currentToken.startsWith('demo-local-token')) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      }
      return Promise.reject(error);
    }
  );
}

attachTokenInterceptor(api);
attachTokenInterceptor(phpApi);

export default api;
