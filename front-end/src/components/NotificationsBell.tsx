import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../auth/constants";
import { useAuth } from "../auth/AuthProvider";
import "../styles/Layout.css";

type Notif = {
  _id: string;
  type: string;
  title: string;
  message: string;
  meta?: any;
  read: boolean;
  createdAt: string;
};

export default function PortalLayout() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const token = useMemo(
    () => auth.accessToken ?? localStorage.getItem("token") ?? "",
    [auth.accessToken]
  );

  useEffect(() => {
    if (!token) return;
    let mounted = true;

    const fetchData = async () => {
      try {
        const { data } = await axios.get(`${API_URL}/notifications?limit=20`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!mounted) return;
        const body = data?.body ?? {};
        setItems(Array.isArray(body.items) ? body.items : []);
        setUnread(typeof body.unread === "number" ? body.unread : 0);
      } catch {}
    };

    fetchData();
    const id = setInterval(fetchData, 20000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [token]);

  const openDropdown = async () => {
    if (!token) return;
    setOpen((v) => !v);
    if (!open) {
      try {
        setLoading(true);
        const { data } = await axios.get(`${API_URL}/notifications?limit=20`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = data?.body ?? {};
        setItems(Array.isArray(body.items) ? body.items : []);
        setUnread(typeof body.unread === "number" ? body.unread : 0);
      } catch {} finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const onMarkOneRead = async (id: string) => {
    try {
      await axios.patch(
        `${API_URL}/notifications/${id}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {}
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
  };

  const onMarkAllRead = async () => {
    try {
      await axios.post(
        `${API_URL}/notifications/read-all`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {}
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  };

  // Navegar según tipo de notificación
  const goFromNotif = (n: Notif) => {
    onMarkOneRead(n._id);

    if (n.type === "quest") {
      navigate("/quests?tab=mine");
      return;
    }
    if (n.type === "quest_commented" || n.type === "quest_liked" || n.type === "quest_disliked") {
      navigate("/quests?tab=feed");
      return;
    }
    if (n.type === "message") {
      const roomId = n.meta?.roomId;
      const uname = n.meta?.fromUsername || "chat";
      if (roomId) navigate(`/chat?room=${roomId}&user=${uname}`);
      else navigate("/chat");
      return;
    }
    if (n.type === "task_assigned") {
      const pid = n.meta?.projectId;
      navigate(`/quests?tab=tasks${pid ? `&project=${pid}` : ""}`);
      return;
    }
    if (n.type === "companion_request") {
      navigate("/search");
      return;
    }
  };

  const go = (path: string) => {
    setOpen(false);
    if (location.pathname !== path) navigate(path);
  };

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <nav className="portal-nav">
          <Link to="/profile">Perfil</Link>
          <Link to="/quests">Quests</Link>
          <Link to="/search">Buscar usuario</Link>
          <span className="portal-username">{auth.user?.username}</span>

          <div className="notif-wrapper" ref={dropdownRef}>
            <button
              className="notif-button"
              aria-label="Notifications"
              onClick={openDropdown}
              title="Notificaciones"
            >
              <span className="bell">🔔</span>
              {!!unread && <span className="notif-badge">{unread}</span>}
            </button>

            {open && (
              <div className="notif-dropdown">
                <div className="notif-header">
                  <strong>Notificaciones</strong>
                  <button
                    className="mark-all"
                    onClick={onMarkAllRead}
                    disabled={!items.some((i) => !i.read)}
                  >
                    Marcar todas como leídas
                  </button>
                </div>

                {loading && <div className="notif-empty">Cargando…</div>}
                {!loading && items.length === 0 && (
                  <div className="notif-empty">Sin notificaciones</div>
                )}

                <ul className="notif-list">
                  {items.map((n) => (
                    <li
                      key={n._id}
                      className={`notif-item ${n.read ? "" : "unread"}`}
                      onClick={() => { setOpen(false); goFromNotif(n); }}
                    >
                      <div className="notif-title">{n.title}</div>
                      <div className="notif-msg">{n.message}</div>
                      <div className="notif-meta">
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="notif-footer">
                  <button className="see-quests" onClick={() => go("/quests")}>
                    Ir a Quests
                  </button>
                  <button className="see-profile" onClick={() => go("/profile")}>
                    Ir a Perfil
                  </button>
                </div>
              </div>
            )}
          </div>

          <button className="logout" onClick={() => auth.logout()}>
            Logout
          </button>
        </nav>
      </header>

      <main className="portal-content">
        <Outlet />
      </main>
    </div>
  );
}
