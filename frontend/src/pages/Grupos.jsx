import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users as UsersIcon, ChevronRight, X } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

export default function Grupos() {
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [createOpen, setCreateOpen] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const load = async () => {
        try {
            const { data } = await api.get("/groups");
            setGroups(data);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const create = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setSubmitting(true);
        try {
            const { data } = await api.post("/groups", { name: name.trim(), description: description.trim(), category: "rotina" });
            setGroups((gs) => [data, ...gs]);
            setCreateOpen(false);
            setName("");
            setDescription("");
            toast.success("Grupo criado");
        } catch (e) {
            toast.error("Erro ao criar grupo");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-md mx-auto px-5 pt-8 pb-safe" data-testid="groups-screen">
            <div className="flex items-end justify-between mb-5">
                <div>
                    <h1 className="font-display text-4xl font-extrabold leading-none">Grupos</h1>
                    <p className="text-sm text-[var(--muted)] mt-1.5">Conecte-se e evolua junto.</p>
                </div>
                <button
                    onClick={() => setCreateOpen(true)}
                    data-testid="group-create"
                    className="btn-neon btn-neon-green inline-flex items-center gap-1.5 text-sm"
                >
                    <Plus size={14} /> Criar
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="w-8 h-8 rounded-full border-2 border-[var(--neon-purple)] border-t-transparent animate-spin" />
                </div>
            ) : groups.length === 0 ? (
                <div className="neon-card p-8 text-center">
                    <div className="text-3xl mb-2">👥</div>
                    <div className="font-semibold">Nenhum grupo ainda</div>
                    <div className="text-sm text-[var(--muted)] mb-4">Crie um grupo e convide pessoas para evoluir junto.</div>
                    <button onClick={() => setCreateOpen(true)} className="btn-neon btn-neon-green inline-flex items-center gap-2">
                        <Plus size={16} /> Criar primeiro grupo
                    </button>
                </div>
            ) : (
                <div className="space-y-3">
                    {groups.map((g) => (
                        <Link
                            key={g.id}
                            to={`/grupos/${g.id}`}
                            className="neon-card p-4 flex items-center gap-3 hover:translate-x-0.5 transition"
                            data-testid={`group-card-${g.id}`}
                        >
                            <div
                                className="w-12 h-12 rounded-2xl grid place-items-center glow-purple"
                                style={{ background: "rgba(176,38,255,0.18)" }}
                            >
                                <UsersIcon size={20} className="text-neon-purple" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <div className="font-semibold truncate">{g.name}</div>
                                    {g.is_admin && (
                                        <span
                                            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                                            style={{ background: "rgba(255,196,0,0.1)", color: "#FFC400", border: "1px solid rgba(255,196,0,0.3)" }}
                                        >
                                            Admin
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-[var(--muted)] truncate">{g.description || "—"}</div>
                                <div className="text-[10px] uppercase tracking-wider text-neon-purple mt-0.5">
                                    {g.category} · {g.members_count} membro{g.members_count === 1 ? "" : "s"}
                                </div>
                            </div>
                            <ChevronRight size={18} className="text-[var(--muted)]" />
                        </Link>
                    ))}
                </div>
            )}

            {createOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3"
                    style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
                    onClick={() => setCreateOpen(false)}
                >
                    <form
                        onSubmit={create}
                        onClick={(e) => e.stopPropagation()}
                        className="neon-card w-full max-w-md p-5 animate-fade-up"
                        data-testid="group-create-modal"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <div className="font-display text-2xl font-extrabold">Novo grupo</div>
                                <div className="text-xs text-[var(--muted)]">Compartilhe sua rotina com pessoas reais.</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCreateOpen(false)}
                                className="w-9 h-9 rounded-full grid place-items-center text-[var(--muted)] hover:text-white"
                                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-strong)" }}
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <div className="space-y-3">
                            <div>
                                <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Nome do grupo</label>
                                <input
                                    className="input-neon"
                                    placeholder="Ex: Galera do treino"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    data-testid="group-name-input"
                                />
                            </div>
                            <div>
                                <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Descrição</label>
                                <input
                                    className="input-neon"
                                    placeholder="Sobre o que é este grupo?"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    data-testid="group-description-input"
                                />
                            </div>
                            <button type="submit" disabled={submitting} className="btn-neon btn-neon-green w-full" data-testid="group-create-submit">
                                {submitting ? "Criando…" : "Criar grupo"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
