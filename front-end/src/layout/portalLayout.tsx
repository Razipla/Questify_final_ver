import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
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
  const [menuOpen, setMenuOpen] = useState(false); 
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const token = useMemo(
    () => auth.accessToken ?? localStorage.getItem("token") ?? "",
    [auth.accessToken]
  );

  // fetch de notificaciones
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
      } catch {
      } finally {
        setLoading(false);
      }
    }
  };

  // cerrar menus al hacer click fuera
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setOpen(false);
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // cerrar menú al navegar
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  // helpers de leído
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

  // aceptar/rechazar desde notificación
  async function respondCompanion(notif: Notif, action: "accept" | "reject") {
    const reqId = notif.meta?.requestId;
    if (!reqId) {
      await Swal.fire("Solicitud inválida", "Falta el identificador de la solicitud.", "error");
      return;
    }
    const confirm = await Swal.fire({
      title: action === "accept" ? "¿Aceptar solicitud?" : "¿Rechazar solicitud?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: action === "accept" ? "Aceptar" : "Rechazar",
      cancelButtonText: "Cancelar",
    });
    if (!confirm.isConfirmed) return;

    try {
      await axios.post(
        `${API_URL}/companions/requests/${reqId}/${action}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      try {
        await axios.patch(
          `${API_URL}/notifications/${notif._id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } catch {}
      setItems((prev) => prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n)));
      setUnread((u) => Math.max(0, u - (notif.read ? 0 : 1)));
      await Swal.fire(
        "Listo",
        action === "accept" ? "Solicitud aceptada." : "Solicitud rechazada.",
        "success"
      );
    } catch (e: any) {
      const msg = e?.response?.data?.body?.error || "No se pudo procesar la solicitud";
      await Swal.fire("Error", msg, "error");
    }
  }

  // links
  const goFromNotif = (n: Notif) => {
    onMarkOneRead(n._id);

    if (n.type === "quest") {
      const qId = n.meta?.questId || "";
      navigate(`/quests?tab=mine${qId ? `&highlight=${qId}` : ""}`);
      return;
    }
    if (n.type === "quest_commented" || n.type === "quest_liked" || n.type === "quest_disliked") {
      const qId = n.meta?.questId || "";
      navigate(`/quests?tab=feed${qId ? `&highlight=${qId}` : ""}`);
      return;
    }
    if (n.type === "message") {
      const roomId = n.meta?.roomId;
      const uname = n.meta?.fromUsername || "chat";
      if (roomId) navigate(`/chat?room=${roomId}&user=${encodeURIComponent(uname)}`);
      else navigate("/chat");
      return;
    }
    if (n.type === "task_assigned") {
      const pid = n.meta?.projectId;
      const tid = n.meta?.taskId;
      navigate(`/quests?tab=tasks${pid ? `&project=${pid}` : ""}${tid ? `&task=${tid}` : ""}`);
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

  async function handleLogout() {
    const { isConfirmed } = await Swal.fire({
      title: "¿Cerrar sesión?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, salir",
      cancelButtonText: "Cancelar",
    });
    if (!isConfirmed) return;
    auth.logout();
    navigate("/");
  }

  return (
    <div className="portal-shell">
      <header className="portal-header">
        {/* marca */}
        <div className="brand">
          <Link to="/quests" className="brand-link" aria-label="Ir a inicio">
            <img src="/logo.svg" alt="Questify" className="logo" />
            <span className="brand-text">Questify</span>
          </Link>
        </div>

        {/* navegación desktop */}
        <nav className="portal-nav menu-desktop" aria-label="Navegación principal">
          <Link to="/profile">Perfil</Link>
          <Link to="/quests">Quests</Link>
          <Link to="/search">Buscar usuario</Link>
          <Link to="/quests?tab=tasks">Proyectos / Tareas</Link>
        </nav>

        {/* acciones derecha */}
        <div className="right-actions">
          {auth.user?.username && (
            <span className="portal-username">@{auth.user.username}</span>
          )}

          {/* Notificaciones */}
          <div className="notif-wrapper" ref={dropdownRef}>
            <button
              className="notif-button"
              aria-label="Notificaciones"
              onClick={openDropdown}
              title="Notificaciones"
              aria-expanded={open}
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
                      onClick={() => {
                        setOpen(false);
                        goFromNotif(n);
                      }}
                    >
                      <div className="notif-title">{n.title}</div>
                      <div className="notif-msg">{n.message}</div>
                      <div className="notif-meta">
                        {new Date(n.createdAt).toLocaleString()}
                      </div>

                      {n.type === "companion_request" && (
                        <div className="notif-actions" style={{ marginTop: 8 }}>
                          <button
                            className="btn-accept"
                            onClick={(e) => {
                              e.stopPropagation();
                              respondCompanion(n, "accept");
                            }}
                          >
                            Aceptar
                          </button>
                          <button
                            className="btn-reject"
                            onClick={(e) => {
                              e.stopPropagation();
                              respondCompanion(n, "reject");
                            }}
                          >
                            Rechazar
                          </button>
                        </div>
                      )}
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

          <button className="logout" onClick={handleLogout}>
            Logout
          </button>

          {/* menu hamburguesa */}
          <button
            className="hamburger"
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        {/* menu mobile */}
        <div
          id="mobile-menu"
          ref={mobileMenuRef}
          className={`mobile-menu ${menuOpen ? "open" : ""}`}
        >
          <Link to="/profile" onClick={() => setMenuOpen(false)}>Perfil</Link>
          <Link to="/quests" onClick={() => setMenuOpen(false)}>Quests</Link>
          <Link to="/search" onClick={() => setMenuOpen(false)}>Buscar usuario</Link>
          <Link to="/quests?tab=tasks" onClick={() => setMenuOpen(false)}>Proyectos / Tareas</Link>
        </div>
      </header>

      <main className="portal-content">
        <Outlet />
      </main>
    </div>
  );
}
