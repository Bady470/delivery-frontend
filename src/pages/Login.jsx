import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";

export default function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        try {
            const response = await axiosClient.post("/login", {
                email,
                password,
            });

            const { access_token, user } = response.data;

            // Guardar token local
            localStorage.setItem("token", access_token);

            // Guardar usuario para usarlo en la app
            localStorage.setItem("user", JSON.stringify(user));

            // Redirección según rol
            if (user.role === "admin") {
                navigate("/dashboard");
            } else if (user.role === "camionero") {
                navigate("/camionero");
            } else {
                navigate("/");
            }
        } catch (er) {
            setError("Credenciales incorrectas");
        }
    };

    return (
        <div className="login-container">
            <h2>Iniciar Sesión</h2>

            <form onSubmit={handleLogin}>
                <input
                    type="email"
                    placeholder="Correo electrónico"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <input
                    type="password"
                    placeholder="Contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <button type="submit">Ingresar</button>
            </form>

            {error && <p style={{ color: "red" }}>{error}</p>}
        </div>
    );
}
