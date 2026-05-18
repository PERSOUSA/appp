import { useEffect, useMemo, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { ICON_OPTIONS, COLOR_OPTIONS, GoalIcon } from "@/lib/icons";
import { colorVar, neonGlowClass } from "@/lib/theme";

const PRESETS = [
    { name: "Treinar 4x por semana", description: "Força, foco e disciplina.", target: 4, color: "green", icon: "dumbbell", xp_reward: 120 },
    { name: "Ler 20 páginas", description: "Conhecimento é poder.", target: 20, color: "purple", icon: "book", xp_reward: 90 },
    { name: "Beber 2L de água", description: "Corpo forte, mente afiada.", target: 2, color: "blue", icon: "droplet", xp_reward: 60 },
    { name: "Estudar 1 hora", description: "Consistência > Motivação.", target: 60, color: "pink", icon: "clock", xp_reward: 100 },
];

export default function GoalEditorModal({ state, goals, onClose, onSave, onDelete, onPickGoal }) {
    const editing = state.goal;
    const listMode = state.mode === "list";

    const initial = useMemo(
        () => ({
            name: editing?.name || "",
            description: editing?.description || "",
            target: editing?.target || 1,
            color: editing?.color || "green",
            icon: editing?.icon || "target",
            xp_reward: editing?.xp_reward || 90,
        }),
        [editing],
    );
    const [form, setForm] = useState(initial);
    useEffect(() => setForm(initial), [initial]);

    if (!state.open) return null;

    const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

    const submit = (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        onSave(
            {
                name: form.name.trim(),
                description: form.description.trim(),
                target: Math.max(1, parseInt(form.target, 10) || 1),
                color: form.color,
                icon: form.icon,
                xp_reward: Math.max(10, parseInt(form.xp_reward, 10) || 90),
            },
            editing?.id,
        );
    };

    return (
        <div
            data-testid="goal-modal"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
            onClick={onClose}
        >
            <div
                className="neon-card w-full max-w-md p-5 max-h-[90vh] overflow-y-auto animate-fade-up"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <div className="font-display text-2xl font-extrabold">
                            {listMode ? "Gerenciar metas" : editing ? "Editar meta" : "Nova meta"}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                            {listMode ? "Selecione uma meta para editar" : "Defina, prove e suba de nível."}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        data-testid="goal-modal-close"
                        className="w-9 h-9 rounded-full grid place-items-center text-[var(--muted)] hover:text-white"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-strong)" }}
                    >
                        <X size={16} />
                    </button>
                </div>

                {listMode ? (
                    <div className="space-y-2">
                        {goals.length === 0 && (
                            <div className="text-center text-[var(--muted)] py-6">Nenhuma meta criada.</div>
                        )}
                        {goals.map((g) => (
                            <div
                                key={g.id}
                                className="flex items-center gap-3 p-3 rounded-2xl"
                                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)" }}
                            >
                                <div
                                    className={`w-10 h-10 rounded-xl grid place-items-center ${neonGlowClass(g.color)}`}
                                    style={{ background: `${colorVar(g.color)}1A` }}
                                >
                                    <GoalIcon name={g.icon} size={16} style={{ color: colorVar(g.color) }} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold truncate">{g.name}</div>
                                    <div className="text-xs text-[var(--muted)]">+{g.xp_reward} XP · meta {g.target}</div>
                                </div>
                                <button
                                    onClick={() => onPickGoal(g)}
                                    className="btn-neon btn-neon-outline text-xs px-3 py-1.5"
                                    data-testid={`goal-list-edit-${g.id}`}
                                >
                                    Editar
                                </button>
                                <button
                                    onClick={() => onDelete(g.id)}
                                    aria-label="Excluir"
                                    data-testid={`goal-list-delete-${g.id}`}
                                    className="w-9 h-9 rounded-xl grid place-items-center text-neon-pink"
                                    style={{ background: "rgba(255,45,154,0.08)", border: "1px solid rgba(255,45,154,0.25)" }}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <form onSubmit={submit} className="space-y-4">
                        {!editing && (
                            <div>
                                <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] mb-2">Sugestões</div>
                                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                                    {PRESETS.map((p) => (
                                        <button
                                            key={p.name}
                                            type="button"
                                            onClick={() => setForm({ ...p })}
                                            className="shrink-0 flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-medium"
                                            style={{ background: `${colorVar(p.color)}10`, border: `1px solid ${colorVar(p.color)}33`, color: colorVar(p.color) }}
                                            data-testid={`preset-${p.icon}`}
                                        >
                                            <GoalIcon name={p.icon} size={14} />
                                            {p.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Nome</label>
                            <input
                                className="input-neon"
                                placeholder="Ex: Meditar 10min"
                                value={form.name}
                                onChange={(e) => setField("name", e.target.value)}
                                required
                                data-testid="goal-input-name"
                            />
                        </div>
                        <div>
                            <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Descrição</label>
                            <input
                                className="input-neon"
                                placeholder="Por que isso importa?"
                                value={form.description}
                                onChange={(e) => setField("description", e.target.value)}
                                data-testid="goal-input-description"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Meta (alvo)</label>
                                <input
                                    type="number"
                                    min="1"
                                    className="input-neon"
                                    value={form.target}
                                    onChange={(e) => setField("target", e.target.value)}
                                    data-testid="goal-input-target"
                                />
                            </div>
                            <div>
                                <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">XP ao concluir</label>
                                <input
                                    type="number"
                                    min="10"
                                    step="10"
                                    className="input-neon"
                                    value={form.xp_reward}
                                    onChange={(e) => setField("xp_reward", e.target.value)}
                                    data-testid="goal-input-xp"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Cor</label>
                            <div className="flex gap-2">
                                {COLOR_OPTIONS.map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setField("color", c)}
                                        className={`w-9 h-9 rounded-full transition ${form.color === c ? neonGlowClass(c) : ""}`}
                                        style={{
                                            background: colorVar(c),
                                            transform: form.color === c ? "scale(1.1)" : "scale(1)",
                                            border: form.color === c ? "2px solid white" : "1px solid transparent",
                                        }}
                                        aria-label={c}
                                        data-testid={`goal-color-${c}`}
                                    />
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="text-xs uppercase tracking-wider text-[var(--muted)] mb-2 block">Ícone</label>
                            <div className="grid grid-cols-8 gap-2">
                                {ICON_OPTIONS.map((ic) => (
                                    <button
                                        key={ic}
                                        type="button"
                                        onClick={() => setField("icon", ic)}
                                        className="w-9 h-9 rounded-xl grid place-items-center transition"
                                        style={{
                                            background: form.icon === ic ? `${colorVar(form.color)}22` : "rgba(255,255,255,0.03)",
                                            border: `1px solid ${form.icon === ic ? colorVar(form.color) : "var(--border)"}`,
                                            color: form.icon === ic ? colorVar(form.color) : "var(--muted)",
                                        }}
                                        data-testid={`goal-icon-${ic}`}
                                    >
                                        <GoalIcon name={ic} size={16} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                            {editing && (
                                <button
                                    type="button"
                                    onClick={() => onDelete(editing.id)}
                                    className="btn-neon flex-1"
                                    style={{
                                        background: "rgba(255,45,154,0.08)",
                                        color: "var(--neon-pink)",
                                        border: "1px solid rgba(255,45,154,0.35)",
                                    }}
                                    data-testid="goal-delete"
                                >
                                    Excluir
                                </button>
                            )}
                            <button type="submit" className="btn-neon btn-neon-green flex-1" data-testid="goal-save">
                                {editing ? "Salvar" : "Criar meta"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
