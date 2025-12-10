import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (!storedUser) {
            navigate("/login");
            return;
        }

        const parsedUser = JSON.parse(storedUser);

        if (parsedUser.role !== "admin") {
            navigate("/login");
        } else {
            setUser(parsedUser);
        }
    }, []);

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    return (
        <div style={{ display: "flex", height: "100vh" }}>
            
            {/* Sidebar */}
            <aside
                style={{
                    width: "250px",
                    background: "#1e293b",
                    color: "white",
                    padding: "20px",
                }}
            >
                <h2 style={{ marginBottom: "30px" }}>Admin Panel</h2>

                <ul style={{ listStyle: "none", padding: 0 }}>
                    <li style={{ marginBottom: "15px", cursor: "pointer" }} onClick={() => navigate("/camiones")}>
                        🚚 Gestión de Camiones
                    </li>
                    <li style={{ marginBottom: "15px", cursor: "pointer" }} onClick={() => navigate("/paquetes")}>
                        📦 Gestión de Paquetes
                    </li>
                    <li style={{ marginBottom: "15px", cursor: "pointer" }} onClick={() => navigate("/camioneros")}>
                        👷 Gestión de Camioneros
                    </li>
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

            {/* Contenido */}
            <main style={{ flex: 1, padding: "30px" }}>
                <h1>Bienvenido, Administrador</h1>
                <p>Desde aquí puedes gestionar todo el sistema:</p>

                <ul>
                    <li>🚚 Registrar y administrar camiones</li>
                    <li>👷 Agregar o asignar camioneros</li>
                    <li>📦 Administrar paquetes y entregas</li>
                </ul>
            </main>
        </div>
    );
}
