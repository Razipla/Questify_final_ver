import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { API_URL } from "../auth/constants";
import { useAuth } from "../auth/AuthProvider";
import Swal from "sweetalert2";
import "../styles/Login.css";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const auth = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      Swal.fire("Campos requeridos", "Usuario y contraseña son obligatorios.", "warning");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await response.json().catch(() => null);
      if (!data) {
        Swal.fire("Error", "Respuesta del servidor inválida.", "error");
        return;
      }

      if (response.ok && data.body?.user && data.body?.accessToken) {
        auth.saveUser({ user: data.body.user, accessToken: data.body.accessToken });
        await Swal.fire("¡Bienvenido!", "Inicio de sesión exitoso.", "success");
        navigate("/profile");
      } else {
        Swal.fire("No se pudo iniciar sesión", data.body?.error || "Credenciales inválidas", "error");
      }
    } catch {
      Swal.fire("Error de red", "No se pudo conectar con el servidor.", "error");
    }
  }

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2 className="login-title">Questify</h2>
        <div className="form-group">
          <label htmlFor="username">Usuario</label>
          <input
            id="username"
            className="login-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            className="login-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <button type="submit" className="login-button">Iniciar sesión</button>
        <p className="signup-link">
          No tienes cuenta? <Link to="/signup">Registrate aquí</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
