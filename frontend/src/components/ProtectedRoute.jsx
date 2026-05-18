import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading || user === null) {
        return (
            <div
                data-testid="auth-loading"
                className="min-h-screen flex items-center justify-center bg-[var(--bg)]"
            >
                <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-full border-2 border-[var(--neon-green)] border-t-transparent animate-spin" />
                    <p className="text-[var(--muted)] text-sm">Carregando Voolua…</p>
                </div>
            </div>
        );
    }
    if (!user) {
        const next = location.pathname + location.search;
        return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
    }
    return children;
}
