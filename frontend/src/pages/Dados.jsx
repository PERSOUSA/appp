import { useEffect, useState } from "react";
import { Award, Flame, TrendingUp, Users } from "lucide-react";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

function MiniStat({ icon: Icon, color, label, value }) {
    return (
        <div
            className="neon-card p-3 flex items-center gap-3"
            data-testid={`mini-stat-${label.toLowerCase()}`}
        >
            <div
                className="w-10 h-10 rounded-xl grid place-items-center"
                style={{ background: `${color}1A`, boxShadow: `0 0 14px ${color}33` }}
            >
                <Icon size={16} style={{ color }} />
            </div>
            <div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">{label}</div>
                <div className="font-display text-2xl font-extrabold leading-none mt-0.5">{value}</div>
            </div>
        </div>
    );
}

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    return (
        <div
            className="neon-card px-3 py-2 text-xs"
            style={{ background: "rgba(10,10,10,0.95)" }}
        >
            <div className="text-[var(--muted)]">{label}</div>
            {payload.map((p) => (
                <div key={p.dataKey} className="font-semibold" style={{ color: p.stroke || p.fill }}>
                    {p.value} {p.dataKey === "xp" ? "XP" : "metas"}
                </div>
            ))}
        </div>
    );
};

export default function Dados() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [ranking, setRanking] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([api.get("/users/me/stats"), api.get("/users/ranking")])
            .then(([s, r]) => {
                setStats(s.data);
                setRanking(r.data);
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading || !stats) {
        return (
            <div className="min-h-screen grid place-items-center bg-[var(--bg)]">
                <div className="w-10 h-10 rounded-full border-2 border-[var(--neon-blue)] border-t-transparent animate-spin" />
            </div>
        );
    }

    const chartData = (stats.daily || []).map((d) => ({
        date: d.date.slice(5).replace("-", "/"),
        xp: d.xp,
        completed: d.completed,
    }));

    return (
        <div className="max-w-md mx-auto px-5 pt-8 pb-safe" data-testid="data-screen">
            <h1 className="font-display text-4xl font-extrabold leading-none">Dados</h1>
            <p className="text-sm text-[var(--muted)] mt-1.5 mb-5">Sua evolução nos últimos 14 dias.</p>

            <div className="grid grid-cols-2 gap-3">
                <MiniStat icon={Award} color="#00FF88" label="Nível" value={stats.level} />
                <MiniStat icon={Flame} color="#FF2D9A" label="Streak" value={`${user?.streak || 0}d`} />
                <MiniStat icon={TrendingUp} color="#00C2FF" label="Posição" value={`#${stats.my_position}`} />
                <MiniStat icon={Users} color="#B026FF" label="Grupos" value={stats.groups_count} />
            </div>

            <div className="neon-card p-4 mt-4" data-testid="chart-xp">
                <div className="flex items-center justify-between mb-2">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--muted)]">XP por dia</div>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                    <div className="font-display text-4xl font-extrabold">{user?.xp_total || 0}</div>
                    <div className="text-xs text-[var(--muted)]">XP total</div>
                </div>
                <div style={{ height: 180 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ left: -22, right: 6, top: 8, bottom: 0 }}>
                            <defs>
                                <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#00FF88" stopOpacity={0.55} />
                                    <stop offset="100%" stopColor="#00FF88" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                            <XAxis dataKey="date" stroke="#9ca3af" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval={1} />
                            <YAxis stroke="#9ca3af" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={28} />
                            <Tooltip content={<CustomTooltip />} cursor={{ stroke: "rgba(0,255,136,0.3)" }} />
                            <Area
                                type="monotone"
                                dataKey="xp"
                                stroke="#00FF88"
                                strokeWidth={2.4}
                                fill="url(#xpGrad)"
                                dot={false}
                                activeDot={{ r: 4, fill: "#00FF88", stroke: "#fff", strokeWidth: 1 }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="neon-card p-4 mt-3" data-testid="chart-completed">
                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] mb-2">Metas concluídas / dia</div>
                <div style={{ height: 150 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ left: -22, right: 6, top: 8, bottom: 0 }}>
                            <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                            <XAxis dataKey="date" stroke="#9ca3af" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} interval={1} />
                            <YAxis stroke="#9ca3af" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={28} />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,194,255,0.08)" }} />
                            <Bar dataKey="completed" radius={[6, 6, 0, 0]} fill="#00C2FF" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Ranking */}
            {ranking?.ranking?.length > 0 && (
                <div className="neon-card p-4 mt-3" data-testid="ranking-card">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <div className="font-display text-xl font-bold">Ranking Global</div>
                            <div className="text-xs text-[var(--muted)]">Top {Math.min(10, ranking.ranking.length)} da comunidade</div>
                        </div>
                    </div>
                    <div className="space-y-2">
                        {ranking.ranking.slice(0, 10).map((r) => {
                            const mine = r.id === user?.id;
                            return (
                                <div
                                    key={r.id}
                                    className="flex items-center gap-3 p-2 rounded-xl"
                                    style={{
                                        background: mine ? "rgba(0,255,136,0.06)" : "transparent",
                                        border: mine ? "1px solid rgba(0,255,136,0.25)" : "1px solid transparent",
                                    }}
                                >
                                    <div
                                        className="w-7 h-7 rounded-lg grid place-items-center text-xs font-bold"
                                        style={{
                                            background: r.position <= 3 ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.04)",
                                            color: r.position <= 3 ? "#00FF88" : "#9ca3af",
                                        }}
                                    >
                                        #{r.position}
                                    </div>
                                    <div className="w-8 h-8 rounded-full grid place-items-center overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
                                        {r.avatar ? <img src={r.avatar} className="w-full h-full object-cover" alt="" /> : <span className="text-xs font-bold">{r.name[0]?.toUpperCase()}</span>}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-sm truncate">{r.name} {mine && <span className="text-neon-green text-xs">(você)</span>}</div>
                                        <div className="text-[11px] text-[var(--muted)]">Nível {r.level} · streak {r.streak}d</div>
                                    </div>
                                    <div className="text-sm font-bold tabular-nums">{r.xp_total} <span className="text-[var(--muted)] text-[10px] font-normal">XP</span></div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
