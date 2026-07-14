import axios from 'axios';
import Cookies from 'js-cookie';

const getCsrfToken = () => {
  if (typeof document === 'undefined') return undefined;
  return Cookies.get('csrftoken');
};

const isFormData = (value) => (
  typeof FormData !== 'undefined' && value instanceof FormData
);

const isUnsafeMethod = (method) => (
  ['post', 'put', 'patch', 'delete'].includes(String(method || 'get').toLowerCase())
);

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_ORIGIN || '').replace(/\/$/, '');
const CSRF_ENDPOINT = '/api/csrf-token/';

const httpClient = axios.create({
  baseURL: API_ORIGIN,
  withCredentials: true,
});

const normalizeUrlPath = (url = '') => {
  if (/^https?:\/\//i.test(url)) {
    return new URL(url).pathname;
  }
  return url.startsWith('/') ? url : `/${url}`;
};

const shouldSkipCsrfRefresh = (config) => {
  const path = normalizeUrlPath(config?.url);
  return config?.skipCsrfRetry
    || path === CSRF_ENDPOINT
    || path === '/inicio-sesion/'
    || path === '/api/logout/'
    || path === '/api/current_user/';
};

const refreshCsrfToken = async () => {
  const response = await axios.get(`${API_ORIGIN}${CSRF_ENDPOINT}`, { withCredentials: true });
  return response.data?.csrfToken || getCsrfToken();
};

httpClient.interceptors.request.use(async (config) => {
  let token = getCsrfToken();

  if (!token && isUnsafeMethod(config.method) && !shouldSkipCsrfRefresh(config)) {
    token = await refreshCsrfToken();
  }

  config.headers = config.headers ?? {};
  config.withCredentials = true;

  if (token) {
    config.headers['X-CSRFToken'] = token;
  }

  if (isFormData(config.data)) {
    delete config.headers['Content-Type'];
  } else if (!config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const detail = String(error.response?.data?.detail || error.response?.data || '');
    const shouldRefreshCsrf = error.response?.status === 403
      && isUnsafeMethod(originalRequest?.method)
      && !originalRequest?._csrfRetry
      && !shouldSkipCsrfRefresh(originalRequest)
      && detail.toLowerCase().includes('csrf');

    if (!shouldRefreshCsrf) {
      return Promise.reject(error);
    }

    const token = await refreshCsrfToken();
    originalRequest._csrfRetry = true;
    originalRequest.headers = originalRequest.headers ?? {};
    if (token) originalRequest.headers['X-CSRFToken'] = token;
    return httpClient(originalRequest);
  },
);

export default httpClient;
