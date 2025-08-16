import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import "../styles/Layout.css";
import "../styles/index.css";

export default function UpdateProfile() {
  const auth = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(auth.user?.name || "");
  const [username, setUsername] = useState(auth.user?.username || "");
  const [password, setPassword] = useState("");
  const [profileImage, setProfileImage] = useState(auth.user?.profileImage || "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim() || !username.trim()) {
      Swal.fire("Campos requeridos", "Nombre y usuario son obligatorios.", "warning");
      return;
    }

    try {
      // arma el payload SIN password si está vacío
      const body: any = {
        name: name.trim(),
        username: username.trim(),
        profileImage: profileImage.trim(),
      };
      if (password.trim().length > 0) {
        body.password = password;
      }

      const response = await fetch("http://localhost:5000/api/user", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const msg = data?.body?.error || "Error actualizando perfil";
        Swal.fire("No se pudo guardar", msg, "error");
        return;
        }

      // refresca datos del usuario 
      try {
        const meRes = await fetch("http://localhost:5000/api/user", {
          headers: { Authorization: `Bearer ${auth.accessToken}` },
        });
        const meData = await meRes.json().catch(() => null);
        // si AuthProvider expone setUser
        (auth as any).setUser?.(meData?.body); 
      } catch {}

      await Swal.fire("Cambios guardados", "Tu perfil fue actualizado.", "success");
      // si  AuthProvider no tiene setUser, fuerza reload:
      navigate("/profile");
  
    } catch {
      Swal.fire("Error", "Ocurrió un error al actualizar el perfil.", "error");
    }
  }

  return (
    <div className="portal-content">
      <div className="tabs-row"><h2 style={{ margin: 0 }}>Editar Perfil</h2></div>
      <div className="quest-card">
        <form className="grid-col gap-16" onSubmit={handleSubmit} autoComplete="on">
          <div className="grid-col gap-8">
            <label htmlFor="name"><strong>Nombre</strong></label>
            <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre completo" autoComplete="name" />
          </div>

          <div className="grid-col gap-8">
            <label htmlFor="username"><strong>Usuario</strong></label>
            <input id="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nombre de usuario" autoComplete="username" />
          </div>

          <div className="grid-col gap-8">
            <label htmlFor="profileImage"><strong>URL de Imagen</strong></label>
            <input id="profileImage" className="input" value={profileImage} onChange={(e) => setProfileImage(e.target.value)} placeholder="https://…" />
          </div>

          <div className="grid-col gap-8">
            <label htmlFor="password"><strong>Nueva contraseña</strong> <span className="muted">(opcional)</span></label>
            <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
          </div>

          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-primary" type="submit">Guardar cambios</button>
            <button className="btn" type="button" onClick={() => navigate(-1)}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
