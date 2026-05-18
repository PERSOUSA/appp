import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";
import { Sparkles, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function Signup() {
    const { register } = useAuth();
    const nav = useNavigate();
    const [params] = useSearchParams();
    const next = params.get("next") || "/";

    const [name, setName] = useState("");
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
            await register({ name: name.trim(), email: email.trim(), password });
            toast.success("Conta criada. Vamos voar.");
            nav(next, { replace: true });
        } catch (err) {
            setError(formatApiError(err.response?.data?.detail) || err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[var(--bg)] text-white relative overflow-hidden">
            <div
                aria-hidden
                className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-25 blur-3xl"
                style={{ background: "radial-gradient(circle, rgba(0,194,255,0.6), transparent 60%)" }}
            />
            <div
                aria-hidden
                className="absolute -bottom-40 -left-32 w-96 h-96 rounded-full opacity-25 blur-3xl"
                style={{ background: "radial-gradient(circle, rgba(255,45,154,0.5), transparent 60%)" }}
            />

            <div className="relative max-w-md mx-auto px-6 pt-16 pb-24">
                <div className="flex items-center gap-2 mb-12">
                    <div className="w-10 h-10 rounded-2xl grid place-items-center glow-blue" style={{ background: "rgba(0,194,255,0.1)" }}>
                        <Sparkles size={18} className="text-neon-blue" />
                    </div>
                    <div>
                        <div className="font-display text-2xl font-bold">
                            Voo<span className="text-neon-blue">lua</span>
                        </div>
                        <div className="text-xs text-[var(--muted)] -mt-0.5">Crie sua conta</div>
                    </div>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[0.95] mb-3">
                    Comece a{" "}
                    <span className="text-neon-blue" style={{ textShadow: "0 0 24px rgba(0,194,255,0.45)" }}>
                        evoluir.
                    </span>
                </h1>
                <p className="text-[var(--muted)] mb-10">
                    Defina metas. Prove. Seja validado.
                </p>

                <form onSubmit={submit} className="space-y-4" data-testid="signup-form">
                    <div>
                        <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Nome</label>
                        <input
                            data-testid="signup-name"
                            type="text"
                            required
                            minLength={2}
                            className="input-neon"
                            placeholder="Como devemos te chamar?"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">E-mail</label>
                        <input
                            data-testid="signup-email"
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
                                data-testid="signup-password"
                                type={show ? "text" : "password"}
                                autoComplete="new-password"
                                required
                                minLength={6}
                                className="input-neon pr-12"
                                placeholder="mínimo 6 caracteres"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={() => setShow((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-white"
                                aria-label="Toggle password"
                            >
                                {show ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div
                            data-testid="signup-error"
                            className="text-sm rounded-xl px-3 py-2"
                            style={{ background: "rgba(255,45,154,0.08)", color: "var(--neon-pink)", border: "1px solid rgba(255,45,154,0.2)" }}
                        >
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        data-testid="signup-submit"
                        className="btn-neon w-full disabled:opacity-60"
                        style={{ background: "var(--neon-blue)", color: "#001a22" }}
                    >
                        {loading ? "Criando…" : "Criar conta"}
                    </button>
                </form>

                <p className="text-sm text-[var(--muted)] mt-6 text-center">
                    Já tem conta?{" "}
                    <Link to={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} data-testid="signup-go-login" className="text-neon-blue font-medium hover:underline">
                        Entrar
                    </Link>
                </p>
            </div>
        </div>
    );
}
