import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "@/lib/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null); // null=loading, false=logged out, object=logged in
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        const hasToken = !!localStorage.getItem("voolua_token");
        if (!hasToken) {
            setUser(false);
            setLoading(false);
            return;
        }
        try {
            const { data } = await api.get("/auth/me");
            setUser(data);
        } catch {
            setUser(false);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const persistTokens = (data) => {
        if (data?.access_token) localStorage.setItem("voolua_token", data.access_token);
        if (data?.refresh_token) localStorage.setItem("voolua_refresh", data.refresh_token);
    };

    const login = async (email, password) => {
        const { data } = await api.post("/auth/login", { email, password });
        persistTokens(data);
        setUser(data.user);
        return data.user;
    };
    const register = async (payload) => {
        const { data } = await api.post("/auth/register", payload);
        persistTokens(data);
        setUser(data.user);
        return data.user;
    };
    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } catch {}
        localStorage.removeItem("voolua_token");
        localStorage.removeItem("voolua_refresh");
        setUser(false);
    };

    const updateUser = (patch) => setUser((u) => (u ? { ...u, ...patch } : u));

    return (
        <AuthCtx.Provider
            value={{ user, loading, login, register, logout, refresh, updateUser }}
        >
            {children}
        </AuthCtx.Provider>
    );
}

export function useAuth() {
    return useContext(AuthCtx);
}
