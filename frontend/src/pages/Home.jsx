import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, User, Plus, Check, Edit3, Users as UsersIcon, Zap, TrendingUp, Sparkles, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { GoalIcon, COLOR_OPTIONS, ICON_OPTIONS } from "@/lib/icons";
import { colorVar, levelTitle, neonGlowClass } from "@/lib/theme";
import GoalEditorModal from "@/components/GoalEditorModal";
import { toast } from "sonner";

function StatCard({ color, icon: Icon, label, value, hint, testid, onClick }) {
    return (
        <button
            data-testid={testid}
            onClick={onClick}
            className="neon-card text-left p-4 relative overflow-hidden group min-w-[160px] flex-1 transition-all duration-200"
            style={{ minHeight: 110 }}
        >
            <div className="flex items-center justify-between">
                <div
                    className={`w-9 h-9 rounded-xl grid place-items-center ${neonGlowClass(color)}`}
                    style={{ background: `${colorVar(color)}1A` }}
                >
                    <Icon size={16} style={{ color: colorVar(color) }} />
                </div>
                <TrendingUp size={14} className="text-[var(--muted)] opacity-50 -rotate-45 group-hover:rotate-0 transition" />
            </div>
            <div className="mt-2 text-[10px] uppercase tracking-wider text-[var(--muted)]">{label}</div>
            <div className="font-display text-3xl font-extrabold mt-1">{value}</div>
            {hint && (
                <div className="text-[11px] mt-1" style={{ color: colorVar(color) }}>
                    {hint}
                </div>
            )}
        </button>
    );
}

function GoalCard({ goal, onComplete, onEdit, onRemove }) {
    const pct = Math.min(100, Math.round(((goal.progress || 0) / goal.target) * 100));
    const c = goal.color || "green";
    const colorHex = colorVar(c);

    return (
        <div
            data-testid={`goal-card-${goal.id}`}
            className="neon-card p-4 flex items-center gap-3 group relative"
        >
            <div
                className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${neonGlowClass(c)}`}
                style={{ background: `${colorHex}1A` }}
            >
                <GoalIcon name={goal.icon} size={20} style={{ color: colorHex }} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                    <div className="font-semibold truncate">{goal.name}</div>
                    <div className="text-xs text-[var(--muted)] tabular-nums shrink-0">
                        {goal.progress || 0} / {goal.target}
                    </div>
                </div>
                {goal.description && (
                    <div className="text-xs text-[var(--muted)] truncate">{goal.description}</div>
                )}
                <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, background: colorHex, boxShadow: `0 0 12px ${colorHex}55` }}
                    />
                </div>
            </div>
            <div className="flex items-center gap-1.5">
                <button
                    onClick={() => onEdit(goal)}
                    className="w-9 h-9 rounded-xl grid place-items-center text-[var(--muted)] hover:text-white transition"
                    aria-label="Editar"
                    data-testid={`goal-edit-${goal.id}`}
                >
                    <Edit3 size={14} />
                </button>
                <button
                    onClick={() => onComplete(goal)}
                    disabled={goal.completed}
                    aria-label="Concluir"
                    data-testid={`goal-complete-${goal.id}`}
                    className="w-10 h-10 rounded-2xl grid place-items-center transition-all duration-200 disabled:opacity-100"
                    style={{
                        background: goal.completed ? colorHex : `${colorHex}1A`,
                        border: `1px solid ${colorHex}55`,
                        boxShadow: goal.completed ? `0 0 18px ${colorHex}88` : `0 0 0 ${colorHex}00`,
                    }}
                >
                    <Check size={16} style={{ color: goal.completed ? "#001a14" : colorHex }} />
                </button>
            </div>
        </div>
    );
}

export default function Home() {
    const { user, refresh } = useAuth();
    const nav = useNavigate();
    const [goals, setGoals] = useState([]);
    const [stats, setStats] = useState(null);
    const [ranking, setRanking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editor, setEditor] = useState({ open: false, goal: null });
    const [xpBurst, setXpBurst] = useState(null);

    const load = async () => {
        try {
            const [g, s, r] = await Promise.all([
                api.get("/goals"),
                api.get("/users/me/stats"),
                api.get("/users/ranking"),
            ]);
            setGoals(g.data);
            setStats(s.data);
            setRanking(r.data);
        } catch (e) {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleComplete = async (goal) => {
        try {
            const { data } = await api.post(`/goals/${goal.id}/progress`, { delta: goal.target });
            setGoals((gs) => gs.map((g) => (g.id === goal.id ? data : g)));
            if (data.xp_gained) {
                setXpBurst({ id: Math.random(), value: data.xp_gained, color: goal.color });
                setTimeout(() => setXpBurst(null), 1200);
                toast.success(`+${data.xp_gained} XP — ${goal.name}`);
                refresh();
                api.get("/users/me/stats").then((r) => setStats(r.data));
                api.get("/users/ranking").then((r) => setRanking(r.data));
            }
        } catch (e) {
            toast.error("Não foi possível concluir");
        }
    };

    const handleSave = async (payload, id) => {
        try {
            if (id) {
                const { data } = await api.patch(`/goals/${id}`, payload);
                setGoals((gs) => gs.map((g) => (g.id === id ? data : g)));
                toast.success("Meta atualizada");
            } else {
                const { data } = await api.post("/goals", payload);
                setGoals((gs) => [...gs, data]);
                toast.success("Meta criada");
            }
            setEditor({ open: false, goal: null });
        } catch (e) {
            toast.error("Erro ao salvar");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Excluir esta meta?")) return;
        try {
            await api.delete(`/goals/${id}`);
            setGoals((gs) => gs.filter((g) => g.id !== id));
            setEditor({ open: false, goal: null });
            toast.success("Meta removida");
        } catch (e) {
            toast.error("Erro ao excluir");
        }
    };

    if (loading || !user || !stats) {
        return (
            <div className="min-h-screen grid place-items-center bg-[var(--bg)]">
                <div className="w-10 h-10 rounded-full border-2 border-[var(--neon-green)] border-t-transparent animate-spin" />
            </div>
        );
    }

    const completedToday = goals.filter((g) => g.completed).length;
    const totalToday = goals.length;
    const levelPct = Math.round((stats.xp_in_level / stats.xp_required) * 100);
    const firstName = (user.name || "").split(" ")[0];
    const myPos = ranking?.my_position || stats.my_position;
    const totalUsers = ranking?.total_users || stats.total_users || 1;
    const topPercent = Math.max(0.1, ((myPos / totalUsers) * 100)).toFixed(1);

    return (
        <div className="max-w-md mx-auto px-5 pt-6 pb-safe">
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-2xl grid place-items-center glow-green" style={{ background: "rgba(0,255,136,0.1)" }}>
                        <Sparkles size={16} className="text-neon-green" />
                    </div>
                    <div>
                        <div className="font-display text-xl font-bold leading-none">
                            Voo<span className="text-neon-green">lua</span>
                        </div>
                        <div className="text-[10px] text-[var(--muted)]">Suba de nível de verdade</div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        data-testid="header-notifications"
                        className="w-9 h-9 rounded-2xl grid place-items-center text-[var(--muted)] hover:text-white relative"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}
                    >
                        <Bell size={16} />
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-neon-green" />
                    </button>
                    <button
                        data-testid="header-profile"
                        onClick={() => nav("/perfil")}
                        className="w-9 h-9 rounded-2xl grid place-items-center text-[var(--muted)] hover:text-white"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}
                    >
                        <User size={16} />
                    </button>
                </div>
            </div>

            {/* Hero */}
            <div
                data-testid="home-hero"
                className="neon-card p-5 relative overflow-hidden mb-4"
                style={{
                    background: "linear-gradient(135deg, rgba(0,255,136,0.08), rgba(0,194,255,0.04) 60%, transparent)",
                    borderColor: "rgba(0,255,136,0.18)",
                }}
            >
                <div
                    aria-hidden
                    className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl"
                    style={{ background: "rgba(0,255,136,0.18)" }}
                />
                <div className="relative flex items-stretch gap-4">
                    <div className="relative w-24 h-24 shrink-0">
                        <div className="absolute inset-0 rounded-full animate-pulse-ring" />
                        <div
                            className="w-24 h-24 rounded-full grid place-items-center glow-green overflow-hidden animate-float"
                            style={{ background: "radial-gradient(circle at 30% 30%, rgba(0,255,136,0.2), rgba(0,0,0,0.6))" }}
                        >
                            {user.avatar ? (
                                <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <span className="font-display text-3xl font-extrabold text-neon-green">
                                    {(user.name?.[0] || "V").toUpperCase()}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-[10px] uppercase tracking-widest text-[var(--muted)]">
                            Bom te ver, {firstName}
                        </div>
                        <div className="font-display text-3xl sm:text-4xl font-extrabold leading-[0.95] mt-1">
                            Continue<br />
                            <span className="text-neon-green" style={{ textShadow: "0 0 22px rgba(0,255,136,0.45)" }}>
                                evoluindo.
                            </span>
                        </div>
                        <div className="text-xs text-[var(--muted)] mt-1.5">
                            Cada prova, cada passo, conta.
                        </div>
                        <div className="flex items-center gap-5 mt-3">
                            <div>
                                <div className="text-[9px] uppercase tracking-wider text-[var(--muted)]">Nível</div>
                                <div className="flex items-baseline gap-1.5">
                                    <span className="font-display text-3xl font-extrabold text-neon-green">{stats.level}</span>
                                </div>
                                <div className="text-[9px] uppercase tracking-wider text-neon-green">{levelTitle(stats.level)}</div>
                            </div>
                            <div>
                                <div className="text-[9px] uppercase tracking-wider text-[var(--muted)]">Streak</div>
                                <div className="flex items-baseline gap-1">
                                    <span className="font-display text-3xl font-extrabold">{user.streak || 0}</span>
                                    <span className="text-neon-pink">🔥</span>
                                </div>
                                <div className="text-[9px] uppercase tracking-wider text-[var(--muted)]">dias seguidos</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative mt-4">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1.5">
                        <span>XP</span>
                        <span className="tabular-nums">
                            {stats.xp_in_level} / {stats.xp_required}
                        </span>
                        <div
                            className="px-3 py-1 rounded-full text-[11px] font-semibold text-neon-green"
                            style={{ background: "rgba(0,255,136,0.08)", border: "1px solid rgba(0,255,136,0.3)" }}
                        >
                            +{stats.xp_today} XP <span className="text-[var(--muted)] font-normal">hoje</span>
                        </div>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
                        <div
                            className="h-full rounded-full transition-all"
                            style={{
                                width: `${levelPct}%`,
                                background: "linear-gradient(90deg, var(--neon-green), var(--neon-blue))",
                                boxShadow: "0 0 14px rgba(0,255,136,0.7)",
                            }}
                        />
                    </div>
                    <div className="text-[11px] text-[var(--muted)] mt-1.5">
                        Faltam <span className="text-white font-semibold">{stats.xp_required - stats.xp_in_level} XP</span> para o Nível {stats.level + 1}
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
                <StatCard
                    color="green"
                    icon={Zap}
                    label="Metas concluídas"
                    value={`${completedToday}/${totalToday}`}
                    hint={`${totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100)}% concluído`}
                    testid="stat-goals"
                />
                <StatCard
                    color="purple"
                    icon={UsersIcon}
                    label="Grupos"
                    value={stats.groups_count}
                    hint={`${stats.groups_count} ativo${stats.groups_count === 1 ? "" : "s"}`}
                    testid="stat-groups"
                    onClick={() => nav("/grupos")}
                />
                <StatCard
                    color="blue"
                    icon={TrendingUp}
                    label="Posição geral"
                    value={`#${myPos || "—"}`}
                    hint={`Top ${topPercent}% da comunidade`}
                    testid="stat-rank"
                    onClick={() => nav("/dados")}
                />
            </div>

            {/* Goals */}
            <div className="flex items-end justify-between mt-6 mb-3">
                <div>
                    <h2 className="font-display text-2xl font-extrabold leading-none">Objetivos de Hoje</h2>
                    <div className="text-xs text-[var(--muted)] mt-1">Conclua, prove e seja validado.</div>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        data-testid="goals-edit"
                        onClick={() => setEditor({ open: true, goal: null, mode: "list" })}
                        className="px-3 py-1.5 rounded-full text-xs font-medium text-[var(--muted)] hover:text-white"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-strong)" }}
                    >
                        Editar
                    </button>
                    <button
                        data-testid="goals-add"
                        onClick={() => setEditor({ open: true, goal: null })}
                        className="w-9 h-9 rounded-full grid place-items-center text-neon-green glow-green"
                        style={{ background: "rgba(0,255,136,0.08)" }}
                        aria-label="Adicionar meta"
                    >
                        <Plus size={16} />
                    </button>
                </div>
            </div>

            <div className="space-y-3">
                {goals.length === 0 && (
                    <div className="neon-card p-8 text-center">
                        <div className="text-3xl mb-2">🎯</div>
                        <div className="font-semibold">Nenhuma meta ainda</div>
                        <div className="text-sm text-[var(--muted)] mb-4">Crie sua primeira meta para começar.</div>
                        <button
                            onClick={() => setEditor({ open: true, goal: null })}
                            className="btn-neon btn-neon-green inline-flex items-center gap-2"
                        >
                            <Plus size={16} /> Nova meta
                        </button>
                    </div>
                )}
                {goals.map((g) => (
                    <GoalCard
                        key={g.id}
                        goal={g}
                        onComplete={handleComplete}
                        onEdit={(goal) => setEditor({ open: true, goal })}
                        onRemove={handleDelete}
                    />
                ))}

                <button
                    onClick={() => nav("/grupos")}
                    className="neon-card w-full p-4 flex items-center gap-3 text-left mt-2 glow-purple"
                    style={{ background: "linear-gradient(120deg, rgba(176,38,255,0.08), transparent 60%)" }}
                    data-testid="home-group-cta"
                >
                    <div
                        className="w-12 h-12 rounded-2xl grid place-items-center glow-purple"
                        style={{ background: "rgba(176,38,255,0.18)" }}
                    >
                        <UsersIcon size={20} className="text-neon-purple" />
                    </div>
                    <div className="flex-1">
                        <div className="font-semibold">Participe dos grupos</div>
                        <div className="text-xs text-[var(--muted)]">
                            Conecte-se, compartilhe provas e evolua com pessoas que buscam mais.
                        </div>
                    </div>
                    <span
                        className="px-3 py-1.5 rounded-full text-xs font-semibold text-neon-purple shrink-0"
                        style={{ background: "rgba(176,38,255,0.1)", border: "1px solid rgba(176,38,255,0.35)" }}
                    >
                        Ver grupos →
                    </span>
                </button>
            </div>

            {xpBurst && (
                <div
                    key={xpBurst.id}
                    className="fixed left-1/2 top-1/3 z-50 pointer-events-none font-display text-5xl font-extrabold animate-xp-burst"
                    style={{ color: colorVar(xpBurst.color || "green"), textShadow: `0 0 22px ${colorVar(xpBurst.color || "green")}` }}
                >
                    +{xpBurst.value} XP
                </div>
            )}

            <GoalEditorModal
                state={editor}
                goals={goals}
                onClose={() => setEditor({ open: false, goal: null })}
                onSave={handleSave}
                onDelete={handleDelete}
                onPickGoal={(goal) => setEditor({ open: true, goal })}
            />
        </div>
    );
}
