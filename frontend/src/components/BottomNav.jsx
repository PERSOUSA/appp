import { NavLink } from "react-router-dom";
import { Home, BarChart3, Users, Settings, User } from "lucide-react";

const items = [
    { to: "/", icon: Home, label: "Início", testid: "nav-home" },
    { to: "/dados", icon: BarChart3, label: "Dados", testid: "nav-data" },
    { to: "/grupos", icon: Users, label: "Grupos", testid: "nav-groups" },
    { to: "/config", icon: Settings, label: "Config", testid: "nav-config" },
    { to: "/perfil", icon: User, label: "Perfil", testid: "nav-profile" },
];

export default function BottomNav() {
    return (
        <nav
            data-testid="bottom-nav"
            className="fixed bottom-0 inset-x-0 z-40 backdrop-blur-2xl"
            style={{
                background: "rgba(5,5,5,0.78)",
                borderTop: "1px solid var(--border)",
                paddingBottom: "env(safe-area-inset-bottom)",
            }}
        >
            <div className="max-w-md mx-auto grid grid-cols-5 px-2 py-2">
                {items.map(({ to, icon: Icon, label, testid }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === "/"}
                        data-testid={testid}
                        className={({ isActive }) =>
                            `flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition-all duration-200 ${
                                isActive
                                    ? "text-[var(--neon-green)]"
                                    : "text-[var(--muted)] hover:text-white"
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <Icon
                                    size={20}
                                    strokeWidth={2}
                                    style={
                                        isActive
                                            ? { filter: "drop-shadow(0 0 8px rgba(0,255,136,0.7))" }
                                            : {}
                                    }
                                />
                                <span className="text-[10px] font-medium tracking-wide">
                                    {label}
                                </span>
                            </>
                        )}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
