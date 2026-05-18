import { BrowserRouter, Routes, Route, Outlet, useLocation } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import BottomNav from "@/components/BottomNav";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import Home from "@/pages/Home";
import Dados from "@/pages/Dados";
import Grupos from "@/pages/Grupos";
import GrupoChat from "@/pages/GrupoChat";
import Config from "@/pages/Config";
import Perfil from "@/pages/Perfil";
import JoinInvite from "@/pages/JoinInvite";
import { Toaster } from "sonner";
import "@/App.css";

function AppShell() {
    const loc = useLocation();
    const hideNav = /^\/grupos\/[^/]+$/.test(loc.pathname);
    return (
        <div className="min-h-screen bg-[var(--bg)] text-white">
            <Outlet />
            {!hideNav && <BottomNav />}
        </div>
    );
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Toaster
                    position="top-center"
                    theme="dark"
                    toastOptions={{
                        style: {
                            background: "rgba(17,17,17,0.96)",
                            border: "1px solid rgba(0,255,136,0.25)",
                            color: "#fff",
                            borderRadius: 14,
                        },
                    }}
                />
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route
                        path="/join/:code"
                        element={
                            <ProtectedRoute>
                                <JoinInvite />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        element={
                            <ProtectedRoute>
                                <AppShell />
                            </ProtectedRoute>
                        }
                    >
                        <Route path="/" element={<Home />} />
                        <Route path="/dados" element={<Dados />} />
                        <Route path="/grupos" element={<Grupos />} />
                        <Route path="/grupos/:id" element={<GrupoChat />} />
                        <Route path="/config" element={<Config />} />
                        <Route path="/perfil" element={<Perfil />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
