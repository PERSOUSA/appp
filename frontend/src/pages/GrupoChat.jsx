import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Users as UsersIcon,
    UserPlus,
    Send,
    Image as ImageIcon,
    Check,
    X,
    Copy,
    Share2,
    Shield,
    ChevronDown,
} from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const POLL_MS = 4000;

function formatHM(iso) {
    try {
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
        return "";
    }
}

function MessageBubble({ msg, mine, isMember, onVote }) {
    const approved = msg.approved;
    const proofLabel = approved === true ? "APROVADA" : approved === false ? "REPROVADA" : "EM JULGAMENTO";
    const proofColor = approved === true ? "#00FF88" : approved === false ? "#FF2D9A" : "#00C2FF";

    return (
        <div className={`flex ${mine ? "justify-end" : "justify-start"} mb-2`} data-testid={`msg-${msg.id}`}>
            <div className={`max-w-[80%] ${mine ? "items-end" : "items-start"} flex flex-col gap-1`}>
                {!mine && (
                    <div className="text-[11px] text-neon-blue font-medium px-1">{msg.user_name}</div>
                )}
                <div
                    className="rounded-2xl px-3 py-2"
                    style={{
                        background: mine ? "rgba(0,255,136,0.06)" : "rgba(255,255,255,0.04)",
                        border: `1px solid ${mine ? "rgba(0,255,136,0.25)" : "var(--border)"}`,
                    }}
                >
                    {msg.is_proof && (
                        <div className="flex items-center gap-1.5 mb-1">
                            <Shield size={12} style={{ color: proofColor }} />
                            <span
                                className="text-[9px] font-bold uppercase tracking-wider"
                                style={{ color: proofColor }}
                            >
                                Prova · {msg.proof_goal_name || "meta"} · {proofLabel}
                            </span>
                        </div>
                    )}
                    {msg.image && (
                        <img
                            src={msg.image}
                            alt="prova"
                            className="rounded-xl mb-1 max-w-full"
                            style={{ maxHeight: 320 }}
                        />
                    )}
                    {msg.text && <div className="text-sm whitespace-pre-wrap break-words">{msg.text}</div>}
                    <div className="flex items-center justify-between mt-1 gap-3">
                        <div className="text-[10px] text-[var(--muted)]">{formatHM(msg.created_at)}</div>
                        {msg.is_proof && !mine && isMember && (
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => onVote(msg.id, 1)}
                                    data-testid={`vote-up-${msg.id}`}
                                    className="px-2 py-0.5 rounded-full flex items-center gap-1 text-[10px] font-semibold"
                                    style={{
                                        background: "rgba(0,255,136,0.08)",
                                        color: "#00FF88",
                                        border: "1px solid rgba(0,255,136,0.3)",
                                    }}
                                >
                                    <Check size={10} /> {msg.votes_up?.length || 0}
                                </button>
                                <button
                                    onClick={() => onVote(msg.id, -1)}
                                    data-testid={`vote-down-${msg.id}`}
                                    className="px-2 py-0.5 rounded-full flex items-center gap-1 text-[10px] font-semibold"
                                    style={{
                                        background: "rgba(255,45,154,0.08)",
                                        color: "#FF2D9A",
                                        border: "1px solid rgba(255,45,154,0.3)",
                                    }}
                                >
                                    <X size={10} /> {msg.votes_down?.length || 0}
                                </button>
                            </div>
                        )}
                        {msg.is_proof && (mine || !isMember) && (
                            <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
                                <span className="flex items-center gap-1 text-neon-green">
                                    <Check size={10} /> {msg.votes_up?.length || 0}
                                </span>
                                <span className="flex items-center gap-1 text-neon-pink">
                                    <X size={10} /> {msg.votes_down?.length || 0}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function InviteModal({ group, onClose }) {
    const [invites, setInvites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);

    const load = async () => {
        try {
            const { data } = await api.get(`/groups/${group.id}/invites`);
            setInvites(data);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const buildLink = (code) => `${window.location.origin}/join/${code}`;

    const create = async () => {
        setCreating(true);
        try {
            const { data } = await api.post(`/groups/${group.id}/invites`);
            setInvites((arr) => [data, ...arr]);
            try {
                await navigator.clipboard.writeText(buildLink(data.code));
                toast.success("Link copiado");
            } catch {}
        } finally {
            setCreating(false);
        }
    };

    const copy = async (code) => {
        try {
            await navigator.clipboard.writeText(buildLink(code));
            toast.success("Link copiado");
        } catch {
            toast.error("Falha ao copiar");
        }
    };

    const share = async (code) => {
        const url = buildLink(code);
        if (navigator.share) {
            try {
                await navigator.share({ title: `Convite para ${group.name}`, url });
            } catch {}
        } else {
            copy(code);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
            onClick={onClose}
        >
            <div
                className="neon-card w-full max-w-md p-5 max-h-[80vh] overflow-y-auto animate-fade-up"
                onClick={(e) => e.stopPropagation()}
                data-testid="invite-modal"
            >
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <div className="font-display text-xl font-extrabold">Convidar para o grupo</div>
                        <div className="text-xs text-[var(--muted)]">Compartilhe um link de convite. Quem entrar via link vira <b>membro</b>.</div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-9 h-9 rounded-full grid place-items-center text-[var(--muted)] hover:text-white"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-strong)" }}
                    >
                        <X size={16} />
                    </button>
                </div>
                <button
                    onClick={create}
                    disabled={creating}
                    className="btn-neon w-full mb-3 inline-flex items-center justify-center gap-2 glow-blue"
                    style={{ background: "transparent", color: "var(--neon-blue)", border: "1px solid rgba(0,194,255,0.4)" }}
                    data-testid="invite-generate"
                >
                    <UserPlus size={14} /> {creating ? "Gerando…" : "Gerar novo convite"}
                </button>
                <div className="space-y-2">
                    {loading ? (
                        <div className="text-center py-6 text-[var(--muted)]">Carregando…</div>
                    ) : invites.length === 0 ? (
                        <div className="text-center py-6 text-[var(--muted)] text-sm">Nenhum convite ainda.</div>
                    ) : (
                        invites.map((inv) => (
                            <div
                                key={inv.id}
                                className="flex items-center gap-2 p-2.5 rounded-xl"
                                style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)" }}
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="text-xs truncate">{buildLink(inv.code)}</div>
                                    <div className="text-[10px] text-[var(--muted)]">
                                        Código: {inv.code}
                                        {inv.used && <span className="text-neon-pink ml-2">· já utilizado</span>}
                                    </div>
                                </div>
                                <button
                                    onClick={() => copy(inv.code)}
                                    className="w-9 h-9 rounded-lg grid place-items-center text-[var(--muted)] hover:text-white"
                                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-strong)" }}
                                    aria-label="Copiar"
                                    data-testid={`invite-copy-${inv.id}`}
                                >
                                    <Copy size={14} />
                                </button>
                                <button
                                    onClick={() => share(inv.code)}
                                    className="w-9 h-9 rounded-lg grid place-items-center text-neon-green"
                                    style={{ background: "rgba(0,255,136,0.06)", border: "1px solid rgba(0,255,136,0.3)" }}
                                    aria-label="Compartilhar"
                                >
                                    <Share2 size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

function ProofPicker({ goals, onPick, onClose }) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center p-3"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
            onClick={onClose}
        >
            <div
                className="neon-card w-full max-w-md p-4 animate-fade-up"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="font-display text-lg font-bold mb-2">Enviar prova de qual meta?</div>
                <div className="text-xs text-[var(--muted)] mb-3">A próxima imagem/mensagem ficará marcada como prova.</div>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                    <button
                        onClick={() => onPick(null)}
                        className="w-full text-left p-3 rounded-xl"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}
                    >
                        <div className="text-sm">Apenas mensagem (sem prova)</div>
                    </button>
                    {goals.map((g) => (
                        <button
                            key={g.id}
                            onClick={() => onPick(g)}
                            data-testid={`proof-pick-${g.id}`}
                            className="w-full text-left p-3 rounded-xl flex items-center gap-2"
                            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)" }}
                        >
                            <span
                                className="w-2 h-2 rounded-full"
                                style={{ background: `var(--neon-${g.color || "green"})` }}
                            />
                            <span className="text-sm font-medium">{g.name}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function GrupoChat() {
    const { id } = useParams();
    const { user } = useAuth();
    const nav = useNavigate();
    const [group, setGroup] = useState(null);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(true);
    const [showInvite, setShowInvite] = useState(false);
    const [goals, setGoals] = useState([]);
    const [proofMode, setProofMode] = useState(null); // selected goal id
    const [pickerOpen, setPickerOpen] = useState(false);
    const fileRef = useRef(null);
    const endRef = useRef(null);

    const loadGroup = async () => {
        try {
            const { data } = await api.get(`/groups/${id}`);
            setGroup(data);
        } catch {
            toast.error("Grupo não encontrado");
            nav("/grupos");
        }
    };

    const loadMessages = async () => {
        try {
            const { data } = await api.get(`/groups/${id}/messages`);
            setMessages(data);
        } catch {}
    };

    useEffect(() => {
        setLoading(true);
        Promise.all([loadGroup(), loadMessages(), api.get("/goals").then((r) => setGoals(r.data))]).finally(() =>
            setLoading(false),
        );
        const t = setInterval(loadMessages, POLL_MS);
        return () => clearInterval(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length]);

    const send = async (image) => {
        const payload = {
            text: text.trim() || null,
            image: image || null,
            proof_goal_id: proofMode || null,
        };
        if (!payload.text && !payload.image) return;
        try {
            const { data } = await api.post(`/groups/${id}/messages`, payload);
            setMessages((m) => [...m, data]);
            setText("");
            setProofMode(null);
        } catch (e) {
            toast.error("Falha ao enviar");
        }
    };

    const handleFile = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        if (f.size > 2 * 1024 * 1024) {
            toast.error("Imagem grande demais (máx 2MB)");
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            send(reader.result);
        };
        reader.readAsDataURL(f);
        e.target.value = "";
    };

    const vote = async (messageId, value) => {
        try {
            const { data } = await api.post(`/groups/${id}/messages/${messageId}/vote`, { value });
            setMessages((arr) => arr.map((m) => (m.id === messageId ? data : m)));
        } catch (e) {
            const detail = e.response?.data?.detail;
            toast.error(typeof detail === "string" ? detail : "Erro ao votar");
        }
    };

    const selectedGoal = useMemo(() => goals.find((g) => g.id === proofMode), [goals, proofMode]);

    if (loading || !group) {
        return (
            <div className="min-h-screen grid place-items-center bg-[var(--bg)]">
                <div className="w-10 h-10 rounded-full border-2 border-[var(--neon-purple)] border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto min-h-screen flex flex-col" data-testid="group-chat-screen">
            {/* Header */}
            <div
                className="sticky top-0 z-30 px-4 py-3 flex items-center gap-3"
                style={{ background: "rgba(5,5,5,0.85)", backdropFilter: "blur(10px)", borderBottom: "1px solid var(--border)" }}
            >
                <button
                    onClick={() => nav("/grupos")}
                    className="w-9 h-9 rounded-full grid place-items-center text-[var(--muted)] hover:text-white"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-strong)" }}
                    aria-label="Voltar"
                    data-testid="group-back"
                >
                    <ArrowLeft size={16} />
                </button>
                <div
                    className="w-10 h-10 rounded-2xl grid place-items-center glow-purple"
                    style={{ background: "rgba(176,38,255,0.18)" }}
                >
                    <UsersIcon size={18} className="text-neon-purple" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{group.name}</div>
                    <div className="text-[10px] uppercase tracking-wider text-neon-purple">
                        {group.category} · {group.members_count} membro{group.members_count === 1 ? "" : "s"}
                    </div>
                </div>
                <button
                    onClick={() => setShowInvite(true)}
                    data-testid="group-invite-btn"
                    className="px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 glow-blue"
                    style={{ background: "transparent", color: "var(--neon-blue)", border: "1px solid rgba(0,194,255,0.4)" }}
                >
                    <UserPlus size={12} /> Convidar
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4" style={{ paddingBottom: 140 }}>
                {messages.length === 0 ? (
                    <div className="text-center text-[var(--muted)] py-12 text-sm">
                        Sem mensagens ainda. Envie a primeira prova!
                    </div>
                ) : (
                    messages.map((m) => (
                        <MessageBubble
                            key={m.id}
                            msg={m}
                            mine={m.user_id === user.id}
                            isMember={true}
                            onVote={vote}
                        />
                    ))
                )}
                <div ref={endRef} />
            </div>

            {/* Composer */}
            <div
                className="fixed bottom-0 inset-x-0 z-30 max-w-md mx-auto"
                style={{ background: "rgba(5,5,5,0.92)", backdropFilter: "blur(10px)", borderTop: "1px solid var(--border)", paddingBottom: "env(safe-area-inset-bottom)" }}
            >
                {selectedGoal && (
                    <div className="px-3 pt-2">
                        <div
                            className="rounded-full px-3 py-1 text-[11px] font-semibold inline-flex items-center gap-2"
                            style={{ background: `var(--neon-${selectedGoal.color})1A`, color: `var(--neon-${selectedGoal.color})`, border: `1px solid var(--neon-${selectedGoal.color})55` }}
                        >
                            <Shield size={11} /> Prova: {selectedGoal.name}
                            <button onClick={() => setProofMode(null)} aria-label="cancelar">
                                <X size={11} />
                            </button>
                        </div>
                    </div>
                )}
                <div className="flex items-center gap-2 px-3 py-2">
                    <button
                        onClick={() => setPickerOpen(true)}
                        className="w-10 h-10 rounded-2xl grid place-items-center text-[var(--muted)] hover:text-white shrink-0"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-strong)" }}
                        aria-label="Selecionar meta"
                        data-testid="composer-proof-btn"
                    >
                        <Shield size={16} />
                    </button>
                    <button
                        onClick={() => fileRef.current?.click()}
                        className="w-10 h-10 rounded-2xl grid place-items-center text-[var(--muted)] hover:text-white shrink-0"
                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-strong)" }}
                        aria-label="Enviar imagem"
                        data-testid="composer-image-btn"
                    >
                        <ImageIcon size={16} />
                    </button>
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
                    <input
                        className="input-neon flex-1"
                        placeholder="Mensagem ou prova…"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                send();
                            }
                        }}
                        data-testid="composer-input"
                    />
                    <button
                        onClick={() => send()}
                        className="w-10 h-10 rounded-2xl grid place-items-center shrink-0 glow-green"
                        style={{ background: "var(--neon-green)", color: "#001a14" }}
                        aria-label="Enviar"
                        data-testid="composer-send"
                    >
                        <Send size={16} />
                    </button>
                </div>
            </div>

            {showInvite && <InviteModal group={group} onClose={() => setShowInvite(false)} />}
            {pickerOpen && (
                <ProofPicker
                    goals={goals}
                    onClose={() => setPickerOpen(false)}
                    onPick={(g) => {
                        setProofMode(g ? g.id : null);
                        setPickerOpen(false);
                    }}
                />
            )}
        </div>
    );
}
