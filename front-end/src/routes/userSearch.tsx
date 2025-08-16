import React, { useState } from "react";
import axios from "axios";
import { API_URL } from "../auth/constants";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import Swal from "sweetalert2";
import "../styles/Layout.css";
import "../styles/index.css";

type FoundUser = {
  id: string;
  username: string;
  name: string;
  profileImage?: string;
};

const UserSearch: React.FC = () => {
  const [query, setQuery] = useState("");
  const [user, setUser] = useState<FoundUser | null>(null);
  const nav = useNavigate();
  const { accessToken, user: me } = useAuth();

  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;

  const handleSearch = async () => {
    setUser(null);
    if (!query.trim()) {
      await Swal.fire("Dato inválido", "Ingresa un usuario", "warning");
      return;
    }
    try {
      const { data } = await axios.get(`${API_URL}/users/search`, {
        params: { username: query.trim() },
      });
      setUser(data.body);
    } catch (e: any) {
      const msg = e?.response?.status === 404 ? "Usuario no encontrado" : "Error buscando usuario";
      await Swal.fire("Búsqueda", msg, "error");
    }
  };

  const handleStartChat = async () => {
    if (!user) return;
    try {
      const { data } = await axios.post(
        `${API_URL}/room`,
        { participantId: user.id },
        { headers }
      );
      const roomId = data.body.roomId;
      nav(`/chat?room=${roomId}&user=${user.username}`);
    } catch (e: any) {
      const msg = e?.response?.data?.body?.error || "No se pudo crear la sala";
      await Swal.fire("Chat", msg, "error");
    }
  };

  const handleAddCompanion = async () => {
    if (!user) return;

    if (me && String((me as any)._id || (me as any).id) === String(user.id)) {
      await Swal.fire("Invitación", "No puedes invitarte a ti mismo", "info");
      return;
    }

    try {
      await axios.post(
        `${API_URL}/companions/requests`,
        { to: user.id },
        { headers }
      );
      await Swal.fire("Solicitud", "Enviada ", "success");
    } catch (e: any) {
      const st = e?.response?.status;
      const bodyErr = e?.response?.data?.body?.error;

      let msg = "Error creando solicitud";
      if (st === 409) msg = "Solicitud ya enviada";
      else if (st === 404) msg = "Usuario no encontrado";
      else if (st === 400 && bodyErr) msg = bodyErr;

      await Swal.fire("No se pudo enviar", msg, "error");
    }
  };

  return (
    <div className="portal-content">
      <div className="tabs-row">
        <h2 style={{ margin: 0 }}>Buscar usuario</h2>
      </div>

      <div className="quest-card">
        <div className="row gap-8 wrap">
          <input
            className="input"
            type="text"
            placeholder="Ingresa @usuario..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button className="btn btn-primary" onClick={handleSearch}>Buscar</button>
        </div>

        {user && (
          <div className="quest-card" style={{ marginTop: 12 }}>
            <div className="row gap-12">
              <img
                src={user.profileImage || "https://via.placeholder.com/48"}
                alt={user.username}
                className="avatar"
                style={{ width: 48, height: 48 }}
              />
              <div className="grid-col">
                <strong>{user.name}</strong>
                <span className="muted">@{user.username}</span>
              </div>
            </div>

            <div className="row gap-12" style={{ marginTop: 12 }}>
              <button className="btn btn-outline" onClick={handleStartChat}>Iniciar chat</button>
              <button className="btn btn-primary" onClick={handleAddCompanion}>Agregar amigo</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserSearch;
