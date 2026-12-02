import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ??
    (import.meta.env.PROD ? "" : "http://localhost:4500"),
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// In-memory TTL cache + in-flight deduplication for public read-only catalog endpoints
const CACHEABLE_PREFIXES = [
  "/api/marketplace/categories",
  "/api/marketplace/packages",
  "/api/workers/categories",
];
const TTL_MS = 45_000;
const responseCache = new Map();
const inFlight = new Map();

const originalGet = api.get.bind(api);
api.get = (url, config) => {
  const isCacheable =
    !config?.params &&
    CACHEABLE_PREFIXES.some((prefix) => url === prefix);

  if (!isCacheable) {
    return originalGet(url, config);
  }

  const now = Date.now();
  const cached = responseCache.get(url);
  if (cached && now - cached.ts < TTL_MS) {
    return Promise.resolve(cached.res);
  }

  if (inFlight.has(url)) {
    return inFlight.get(url);
  }

  const reqPromise = originalGet(url, config)
    .then((res) => {
      responseCache.set(url, { ts: Date.now(), res });
      inFlight.delete(url);
      return res;
    })
    .catch((err) => {
      inFlight.delete(url);
      throw err;
    });

  inFlight.set(url, reqPromise);
  return reqPromise;
};

export default api;
