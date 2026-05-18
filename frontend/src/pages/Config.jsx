import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api, { formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Moon, Bell, Shield, User, LogOut, Download, Trash2, ChevronRight, KeyRound, X } from "lucide-react";

function Row({ icon: Icon, label, hint, onClick, danger, testid }) {
    return (
        <button
            onClick={onClick}
            data-testid={testid}
            className="w-full p-4 flex items-center gap-3 hover:bg-white/[0.02] transition rounded-2xl text-left"
            style={{ border: "1px solid var(--border)" }}
        >
            <div
                className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                style={{
                    background: danger ? "rgba(255,45,154,0.08)" : "rgba(255,255,255,0.04)",
                    color: danger ? "var(--neon-pink)" : "var(--text)",
                }}
            >
                <Icon size={16} />
            </div>
            <div className="flex-1 min-w-0">
                <div className={`font-semibold ${danger ? "text-neon-pink" : ""}`}>{label}</div>
                {hint && <div className="text-xs text-[var(--muted)]">{hint}</div>}
            </div>
            <ChevronRight size={16} className="text-[var(--muted)]" />
        </button>
    );
}

function Toggle({ icon: Icon, label, hint, value, onChange, testid }) {
    return (
        <div
            className="w-full p-4 flex items-center gap-3 rounded-2xl"
            style={{ border: "1px solid var(--border)" }}
            data-testid={testid}
        >
            <div
                className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                style={{ background: "rgba(255,255,255,0.04)" }}
            >
                <Icon size={16} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="font-semibold">{label}</div>
                {hint && <div className="text-xs text-[var(--muted)]">{hint}</div>}
            </div>
            <button
                onClick={() => onChange(!value)}
                className="w-12 h-7 rounded-full transition relative"
                style={{
                    background: value ? "var(--neon-green)" : "rgba(255,255,255,0.08)",
                    boxShadow: value ? "0 0 12px rgba(0,255,136,0.55)" : "none",
                }}
                aria-pressed={value}
            >
                <span
                    className="absolute top-1 w-5 h-5 rounded-full bg-white transition"
                    style={{ left: value ? "calc(100% - 24px)" : 4 }}
                />
            </button>
        </div>
    );
}

function ChangePasswordModal({ onClose }) {
    const [cur, setCur] = useState("");
    const [next, setNext] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            await api.post("/users/me/password", { current_password: cur, new_password: next });
            toast.success("Senha alterada");
            onClose();
        } catch (e) {
            toast.error(formatApiError(e.response?.data?.detail) || "Erro");
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="fixed inset-0 z-50 grid place-items-center p-3" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }} onClick={onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="neon-card w-full max-w-sm p-5 animate-fade-up">
                <div className="flex items-center justify-between mb-4">
                    <div className="font-display text-xl font-bold">Alterar senha</div>
                    <button type="button" onClick={onClose} className="w-9 h-9 rounded-full grid place-items-center text-[var(--muted)]"><X size={16} /></button>
                </div>
                <div className="space-y-3">
                    <input className="input-neon" type="password" placeholder="Senha atual" value={cur} onChange={(e) => setCur(e.target.value)} required />
                    <input className="input-neon" type="password" minLength={6} placeholder="Nova senha (min 6)" value={next} onChange={(e) => setNext(e.target.value)} required />
                    <button disabled={busy} className="btn-neon btn-neon-green w-full">{busy ? "Salvando…" : "Salvar"}</button>
                </div>
            </form>
        </div>
    );
}

export default function Config() {
    const { logout, user } = useAuth();
    const nav = useNavigate();
    const [notif, setNotif] = useState(localStorage.getItem("voolua_notif") !== "0");
    const [privacy, setPrivacy] = useState(localStorage.getItem("voolua_privacy") === "1");
    const [pwdOpen, setPwdOpen] = useState(false);

    const setNotifP = (v) => {
        setNotif(v);
        localStorage.setItem("voolua_notif", v ? "1" : "0");
    };
    const setPrivacyP = (v) => {
        setPrivacy(v);
        localStorage.setItem("voolua_privacy", v ? "1" : "0");
    };

    const exportData = async () => {
        try {
            const { data } = await api.get("/users/export");
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `voolua-${user.email}.json`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Dados exportados");
        } catch {
            toast.error("Erro ao exportar");
        }
    };

    const clearCache = () => {
        const keep = { token: localStorage.getItem("voolua_token"), refresh: localStorage.getItem("voolua_refresh") };
        localStorage.clear();
        if (keep.token) localStorage.setItem("voolua_token", keep.token);
        if (keep.refresh) localStorage.setItem("voolua_refresh", keep.refresh);
        toast.success("Cache local limpo");
    };

    const deleteAccount = async () => {
        if (!window.confirm("Tem certeza? Esta ação é permanente.")) return;
        try {
            await api.delete("/users/me");
            await logout();
            toast.success("Conta excluída");
            nav("/login", { replace: true });
        } catch {
            toast.error("Erro ao excluir");
        }
    };

    return (
        <div className="max-w-md mx-auto px-5 pt-8 pb-safe" data-testid="config-screen">
            <h1 className="font-display text-4xl font-extrabold leading-none">Config</h1>
            <p className="text-sm text-[var(--muted)] mt-1.5 mb-6">Personalize sua experiência.</p>

            <div className="space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1 mt-2">Aparência & Privacidade</div>
                <Toggle icon={Moon} label="Tema escuro" hint="Modo neon imersivo (padrão)" value={true} onChange={() => toast("Apenas modo escuro disponível")} testid="config-theme" />
                <Toggle icon={Bell} label="Notificações" hint="Lembretes diários e validações" value={notif} onChange={setNotifP} testid="config-notif" />
                <Toggle icon={Shield} label="Perfil privado" hint="Apareça apenas para seus grupos" value={privacy} onChange={setPrivacyP} testid="config-privacy" />

                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1 mt-5">Conta</div>
                <Row icon={User} label="Editar perfil" hint="Nome e avatar" onClick={() => nav("/perfil")} testid="config-profile" />
                <Row icon={KeyRound} label="Alterar senha" onClick={() => setPwdOpen(true)} testid="config-password" />
                <Row icon={Download} label="Exportar dados" hint="Baixar metas e perfil em JSON" onClick={exportData} testid="config-export" />
                <Row icon={Trash2} label="Limpar cache local" hint="Mantém apenas seu login" onClick={clearCache} testid="config-clear-cache" />
                <Row icon={LogOut} label="Sair" onClick={async () => { await logout(); nav("/login"); }} testid="config-logout" />
                <Row icon={Trash2} label="Excluir conta" danger onClick={deleteAccount} testid="config-delete" />
            </div>

            {pwdOpen && <ChangePasswordModal onClose={() => setPwdOpen(false)} />}
        </div>
    );
}
