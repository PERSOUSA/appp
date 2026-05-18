import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { toast } from "sonner";
import { Users as UsersIcon } from "lucide-react";

export default function JoinInvite() {
    const { code } = useParams();
    const { user, loading } = useAuth();
    const nav = useNavigate();
    const [info, setInfo] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.get(`/invites/${code}`)
            .then((r) => setInfo(r.data))
            .catch(() => setError("Convite inválido ou expirado"));
    }, [code]);

    useEffect(() => {
        if (!loading && !user) {
            nav(`/login?next=/join/${code}`, { replace: true });
        }
    }, [loading, user, code, nav]);

    const accept = async () => {
        setBusy(true);
        try {
            const { data } = await api.post(`/invites/${code}/accept`);
            toast.success(data.already_member ? "Você já é membro" : "Bem-vindo ao grupo!");
            nav(`/grupos/${data.group_id}`, { replace: true });
        } catch (e) {
            const detail = e.response?.data?.detail;
            toast.error(typeof detail === "string" ? detail : "Erro ao entrar");
            setError(typeof detail === "string" ? detail : "Erro ao entrar no grupo");
        } finally {
            setBusy(false);
        }
    };

    if (loading || !user) return null;

    return (
        <div className="min-h-screen bg-[var(--bg)] grid place-items-center px-5">
            <div className="neon-card w-full max-w-md p-6 text-center animate-fade-up">
                <div className="w-16 h-16 rounded-3xl grid place-items-center glow-purple mx-auto" style={{ background: "rgba(176,38,255,0.18)" }}>
                    <UsersIcon size={28} className="text-neon-purple" />
                </div>
                {error ? (
                    <>
                        <div className="font-display text-2xl font-bold mt-4">{error}</div>
                        <button onClick={() => nav("/")} className="btn-neon btn-neon-outline mt-4">Voltar</button>
                    </>
                ) : info ? (
                    <>
                        <div className="text-xs uppercase tracking-wider text-neon-purple mt-3">Convite</div>
                        <div className="font-display text-3xl font-extrabold mt-1">{info.group?.name}</div>
                        <div className="text-sm text-[var(--muted)] mt-1">{info.group?.description || "Compartilhe sua rotina."}</div>
                        <div className="text-xs text-[var(--muted)] mt-2">{info.group?.members_count} membros</div>
                        <button onClick={accept} disabled={busy} className="btn-neon btn-neon-green w-full mt-5" data-testid="invite-accept">
                            {busy ? "Entrando…" : "Entrar no grupo"}
                        </button>
                        <button onClick={() => nav("/")} className="btn-neon btn-neon-outline w-full mt-2">
                            Agora não
                        </button>
                    </>
                ) : (
                    <div className="text-[var(--muted)] mt-4">Carregando…</div>
                )}
            </div>
        </div>
    );
}
