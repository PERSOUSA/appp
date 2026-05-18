export const NEON = {
    green: "#00FF88",
    blue: "#00C2FF",
    purple: "#B026FF",
    pink: "#FF2D9A",
};

export function colorVar(color) {
    return `var(--neon-${color || "green"})`;
}

export function neonGlowClass(color) {
    return (
        {
            green: "glow-green",
            blue: "glow-blue",
            purple: "glow-purple",
            pink: "glow-pink",
        }[color] || "glow-green"
    );
}

export function levelTitle(level) {
    if (level >= 25) return "MESTRE";
    if (level >= 15) return "MENTOR";
    if (level >= 8) return "VETERANO";
    if (level >= 4) return "AVANÇADO";
    if (level >= 2) return "INICIANTE";
    return "NOVATO";
}
