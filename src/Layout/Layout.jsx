import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

export default function Layout({ children }) {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");

        if (!storedUser) {
            navigate("/login");
            return;
        }

        setUser(JSON.parse(storedUser));
    }, []);

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    if (!user) return null;

    return (
        <div style={{ display: "flex", height: "100vh" }}>
            
            {/* SIDEBAR */}
            <aside style={{
                width: "250px",
                background: "#1e293b",
                color: "white",
                padding: "20px"
            }}>
                <h2 style={{ marginBottom: "30px" }}>Menú</h2>

                <ul style={{ listStyle: "none", padding: 0 }}>
                    {user.role === "admin" && (
                        <>
                            <li style={itemStyle} onClick={() => navigate("/dashboard")}>
                                🏠 Dashboard
                            </li>
                            <li style={itemStyle} onClick={() => navigate("/camiones")}>
                                🚚 Camiones
                            </li>
                            <li style={itemStyle} onClick={() => navigate("/paquetes")}>
                                📦 Paquetes
                            </li>
                            <li style={itemStyle} onClick={() => navigate("/camioneros")}>
                                👷 Camioneros
                            </li>
                        </>
                    )}

                    {user.role === "camionero" && (
                        <li style={itemStyle} onClick={() => navigate("/camionero")}>
                            📦 Mis Paquetes
                        </li>
                    )}
                </ul>

                <button
                    onClick={logout}
                    style={{
                        marginTop: "40px",
                        padding: "10px",
                        width: "100%",
                        background: "#ef4444",
                        color: "white",
                        border: "none",
                        cursor: "pointer",
                    }}
                >
                    Cerrar Sesión
                </button>
            </aside>

            {/* CONTENIDO PRINCIPAL */}
            <main style={{ flex: 1, background: "#f1f5f9" }}>
                
                {/* HEADER */}
                <header style={{
                    background: "white",
                    padding: "15px 20px",
                    borderBottom: "1px solid #ccc"
                }}>
                    <strong>Bienvenido: {user.name}</strong>
                </header>

                {/* CONTENIDO */}
                <div style={{ padding: "25px" }}>
                    {children}
                </div>

            </main>
        </div>
    );
}

const itemStyle = {
    marginBottom: "15px",
    cursor: "pointer",
    padding: "8px",
    borderRadius: "5px",
    background: "#334155"
};
