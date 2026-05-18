import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

const api = axios.create({
    baseURL: API_BASE,
    withCredentials: true,
});

// Attach bearer token from localStorage as fallback (cookie may be cross-site blocked)
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("voolua_token");
    if (token) {
        config.headers = config.headers || {};
        config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
});

let refreshing = null;
api.interceptors.response.use(
    (r) => r,
    async (error) => {
        const original = error.config || {};
        const status = error.response?.status;
        if (status === 401 && !original._retry && !original.url?.includes("/auth/")) {
            original._retry = true;
            try {
                if (!refreshing) {
                    const rt = localStorage.getItem("voolua_refresh");
                    refreshing = api
                        .post("/auth/refresh", rt ? { refresh_token: rt } : {})
                        .then((r) => {
                            if (r.data?.access_token) {
                                localStorage.setItem("voolua_token", r.data.access_token);
                            }
                            if (r.data?.refresh_token) {
                                localStorage.setItem("voolua_refresh", r.data.refresh_token);
                            }
                            return r;
                        })
                        .finally(() => {
                            refreshing = null;
                        });
                }
                await refreshing;
                return api(original);
            } catch (e) {
                localStorage.removeItem("voolua_token");
                localStorage.removeItem("voolua_refresh");
            }
        }
        return Promise.reject(error);
    },
);

export function formatApiError(detail) {
    if (detail == null) return "Algo deu errado. Tente novamente.";
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail))
        return detail
            .map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e)))
            .filter(Boolean)
            .join(" ");
    if (detail && typeof detail.msg === "string") return detail.msg;
    return String(detail);
}

export default api;
