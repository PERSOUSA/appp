import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import api, { formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Camera, Edit3, Save, X, Trophy, Flame, Zap, Users as UsersIcon } from "lucide-react";
import { levelTitle } from "@/lib/theme";

function StatTile({ icon: Icon, color, label, value }) {
    return (
        <div className="neon-card p-3 flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl grid place-items-center" style={{ background: `${color}1A`, boxShadow: `0 0 12px ${color}33` }}>
                <Icon size={16} style={{ color }} />
            </div>
            <div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">{label}</div>
                <div className="font-display text-xl font-extrabold leading-none mt-0.5">{value}</div>
            </div>
        </div>
    );
}

export default function Perfil() {
    const { user, updateUser } = useAuth();
    const [edit, setEdit] = useState(false);
    const [name, setName] = useState(user?.name || "");
    const [avatar, setAvatar] = useState(user?.avatar || "");
    const [busy, setBusy] = useState(false);
    const [stats, setStats] = useState(null);
    const fileRef = useRef(null);

    useEffect(() => {
        api.get("/users/me/stats").then((r) => setStats(r.data));
    }, []);

    if (!user) return null;

    const onFile = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        if (f.size > 1024 * 1024) {
            toast.error("Imagem grande demais (máx 1MB)");
            return;
        }
        const reader = new FileReader();
        reader.onload = () => setAvatar(reader.result);
        reader.readAsDataURL(f);
        e.target.value = "";
    };

    const save = async () => {
        setBusy(true);
        try {
            const { data } = await api.patch("/users/me", { name: name.trim(), avatar });
            updateUser({ name: data.name, avatar: data.avatar });
            toast.success("Perfil atualizado");
            setEdit(false);
        } catch (e) {
            toast.error(formatApiError(e.response?.data?.detail) || "Erro");
        } finally {
            setBusy(false);
        }
    };

    const cancel = () => {
        setName(user.name);
        setAvatar(user.avatar || "");
        setEdit(false);
    };

    return (
        <div className="max-w-md mx-auto px-5 pt-8 pb-safe" data-testid="profile-screen">
            <h1 className="font-display text-4xl font-extrabold leading-none">Perfil</h1>
            <p className="text-sm text-[var(--muted)] mt-1.5 mb-5">Sua identidade Voolua.</p>

            <div className="neon-card p-5 flex items-center gap-4 relative overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(0,255,136,0.06), transparent 70%)" }}>
                <div className="relative">
                    <div
                        className="w-20 h-20 rounded-full overflow-hidden grid place-items-center glow-green"
                        style={{ background: "radial-gradient(circle at 30% 30%, rgba(0,255,136,0.2), rgba(0,0,0,0.5))" }}
                    >
                        {avatar ? (
                            <img src={avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <span className="font-display text-2xl font-extrabold text-neon-green">{user.name?.[0]?.toUpperCase() || "V"}</span>
                        )}
                    </div>
                    {edit && (
                        <button
                            onClick={() => fileRef.current?.click()}
                            className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full grid place-items-center glow-green"
                            style={{ background: "var(--neon-green)", color: "#001a14" }}
                            data-testid="profile-avatar-btn"
                        >
                            <Camera size={14} />
                        </button>
                    )}
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
                </div>
                <div className="flex-1 min-w-0">
                    {edit ? (
                        <input className="input-neon" value={name} onChange={(e) => setName(e.target.value)} data-testid="profile-name-input" />
                    ) : (
                        <>
                            <div className="font-display text-2xl font-extrabold truncate">{user.name}</div>
                            <div className="text-xs text-[var(--muted)] truncate">{user.email}</div>
                            <div className="text-[10px] uppercase tracking-widest text-neon-green mt-1">
                                Nível {user.level} · {levelTitle(user.level)}
                            </div>
                        </>
                    )}
                </div>
                {edit ? (
                    <div className="flex flex-col gap-2">
                        <button onClick={save} disabled={busy} className="w-9 h-9 rounded-xl grid place-items-center glow-green" style={{ background: "var(--neon-green)", color: "#001a14" }} data-testid="profile-save">
                            <Save size={14} />
                        </button>
                        <button onClick={cancel} className="w-9 h-9 rounded-xl grid place-items-center text-[var(--muted)]" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-strong)" }}>
                            <X size={14} />
                        </button>
                    </div>
                ) : (
                    <button onClick={() => setEdit(true)} className="btn-neon btn-neon-outline text-xs px-3 py-2 inline-flex items-center gap-1.5" data-testid="profile-edit">
                        <Edit3 size={12} /> Editar
                    </button>
                )}
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
                <StatTile icon={Trophy} color="#00FF88" label="XP Total" value={user.xp_total || 0} />
                <StatTile icon={Flame} color="#FF2D9A" label="Streak" value={`${user.streak || 0}d`} />
                <StatTile icon={Zap} color="#00C2FF" label="Posição" value={stats ? `#${stats.my_position}` : "—"} />
                <StatTile icon={UsersIcon} color="#B026FF" label="Grupos" value={stats?.groups_count ?? 0} />
            </div>

            <div className="neon-card p-4 mt-4">
                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] mb-2">Conquistas</div>
                <div className="grid grid-cols-3 gap-2">
                    {[
                        { name: "Primeira meta", unlocked: (user.xp_total || 0) > 0, color: "#00FF88" },
                        { name: "Streak 7d", unlocked: (user.streak || 0) >= 7, color: "#FF2D9A" },
                        { name: "Nível 5", unlocked: (user.level || 1) >= 5, color: "#00C2FF" },
                        { name: "Grupo ativo", unlocked: (stats?.groups_count || 0) > 0, color: "#B026FF" },
                        { name: "1k XP", unlocked: (user.xp_total || 0) >= 1000, color: "#00FF88" },
                        { name: "Mentor", unlocked: (user.level || 1) >= 15, color: "#FFC400" },
                    ].map((a) => (
                        <div
                            key={a.name}
                            className="p-3 rounded-xl text-center"
                            style={{
                                background: a.unlocked ? `${a.color}10` : "rgba(255,255,255,0.02)",
                                border: `1px solid ${a.unlocked ? `${a.color}55` : "var(--border)"}`,
                                boxShadow: a.unlocked ? `0 0 12px ${a.color}33` : "none",
                                opacity: a.unlocked ? 1 : 0.55,
                            }}
                        >
                            <Trophy size={18} className="mx-auto mb-1" style={{ color: a.unlocked ? a.color : "#9ca3af" }} />
                            <div className="text-[10px] font-semibold tracking-wide">{a.name}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
