import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";
import { Sparkles, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
    const { login } = useAuth();
    const nav = useNavigate();
    const [params] = useSearchParams();
    const next = params.get("next") || "/";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await login(email.trim(), password);
            toast.success("Bem-vindo de volta");
            nav(next, { replace: true });
        } catch (err) {
            const msg = formatApiError(err.response?.data?.detail) || err.message;
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[var(--bg)] text-white relative overflow-hidden">
            <div
                aria-hidden
                className="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-30 blur-3xl"
                style={{ background: "radial-gradient(circle, rgba(0,255,136,0.6), transparent 60%)" }}
            />
            <div
                aria-hidden
                className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full opacity-25 blur-3xl"
                style={{ background: "radial-gradient(circle, rgba(176,38,255,0.55), transparent 60%)" }}
            />

            <div className="relative max-w-md mx-auto px-6 pt-16 pb-24">
                <div className="flex items-center gap-2 mb-12">
                    <div className="w-10 h-10 rounded-2xl grid place-items-center glow-green" style={{ background: "rgba(0,255,136,0.1)" }}>
                        <Sparkles size={18} className="text-neon-green" />
                    </div>
                    <div>
                        <div className="font-display text-2xl font-bold">
                            Voo<span className="text-neon-green">lua</span>
                        </div>
                        <div className="text-xs text-[var(--muted)] -mt-0.5">Suba de nível de verdade</div>
                    </div>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[0.95] mb-3">
                    Entre na sua{" "}
                    <span className="text-neon-green" style={{ textShadow: "0 0 24px rgba(0,255,136,0.45)" }}>
                        evolução.
                    </span>
                </h1>
                <p className="text-[var(--muted)] mb-10">
                    Disciplina real, provas reais, grupos reais.
                </p>

                <form onSubmit={submit} className="space-y-4" data-testid="login-form">
                    <div>
                        <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">E-mail</label>
                        <input
                            data-testid="login-email"
                            type="email"
                            autoComplete="email"
                            required
                            className="input-neon"
                            placeholder="voce@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Senha</label>
                        <div className="relative">
                            <input
                                data-testid="login-password"
                                type={show ? "text" : "password"}
                                autoComplete="current-password"
                                required
                                className="input-neon pr-12"
                                placeholder="sua senha"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShow((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-white"
                                data-testid="login-toggle-password"
                                aria-label="Toggle password"
                            >
                                {show ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div
                            data-testid="login-error"
                            className="text-sm rounded-xl px-3 py-2"
                            style={{ background: "rgba(255,45,154,0.08)", color: "var(--neon-pink)", border: "1px solid rgba(255,45,154,0.2)" }}
                        >
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        data-testid="login-submit"
                        className="btn-neon btn-neon-green w-full disabled:opacity-60"
                    >
                        {loading ? "Entrando…" : "Entrar"}
                    </button>
                </form>

                <p className="text-sm text-[var(--muted)] mt-6 text-center">
                    Novo por aqui?{" "}
                    <Link to={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} data-testid="login-go-signup" className="text-neon-green font-medium hover:underline">
                        Criar conta
                    </Link>
                </p>
            </div>
        </div>
    );
}
