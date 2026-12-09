import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://p8110pz2-8000.use2.devtunnels.ms/api/v1';

const axiosInstance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let cachedCsrfToken: string | null = null;
let csrfPromise: Promise<string | null> | null = null;

async function ensureCsrfToken(): Promise<string | null> {
  if (cachedCsrfToken) return cachedCsrfToken;
  if (csrfPromise) return csrfPromise;
  csrfPromise = axios
    .get(`${API_URL}/auth/csrf/`, { withCredentials: true })
    .then((res) => {
      cachedCsrfToken = res.data?.csrfToken || null;
      return cachedCsrfToken;
    })
    .catch(() => null)
    .finally(() => {
      csrfPromise = null;
    });
  return csrfPromise;
}

export function resetCsrfTokenCache() {
  cachedCsrfToken = null;
}

axiosInstance.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (typeof window !== 'undefined') {
    // Add locale header for multilingual content
    const locale = localStorage.getItem('locale') || 'fa';
    if (config.headers) {
      config.headers['Accept-Language'] = locale;
    }

    // Clean up legacy insecure anonymous session ID if still present in localStorage
    if (localStorage.getItem('abarenergy_session_id') !== null) {
      localStorage.removeItem('abarenergy_session_id');
    }

    // Attach CSRF token on state-changing requests for HttpOnly cookie authentication
    const method = (config.method || 'get').toUpperCase();
    if (!['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method)) {
      const csrf = await ensureCsrfToken();
      if (csrf && config.headers) {
        config.headers['X-CSRFToken'] = csrf;
      }
    }
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: () => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve();
  });
  failedQueue = [];
};

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const reqUrl = originalRequest?.url || '';
    const isAuthEndpoint =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/refresh') ||
      reqUrl.includes('/auth/logout');

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise<void>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => axiosInstance(originalRequest));
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const csrf = await ensureCsrfToken();
        await axios.post(
          `${API_URL}/auth/refresh/`,
          {},
          {
            withCredentials: true,
            headers: csrf ? { 'X-CSRFToken': csrf } : undefined,
          },
        );
        processQueue(null);
        return axiosInstance(originalRequest);
      } catch (err) {
        processQueue(err);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('abarenergy_has_session');
          const locale = localStorage.getItem('locale') || 'fa';
          const currentPath = window.location?.pathname || '';
          if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
            window.location.href = `/${locale}/login`;
          }
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
