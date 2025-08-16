import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { API_URL } from "../auth/constants";
import "../styles/index.css";

type Comment = { text: string; createdAt: string };
type Quest = {
  _id: string;
  title: string;
  username: string;
  idUser: string;
  comments: Comment[];
  likes: number;
  dislikes: number;
};
type Companion = { _id: string; username: string; name: string; profileImage?: string };

type Project = { _id: string; name: string; description?: string };
type Task = {
  _id: string;
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  status: "pending" | "in_progress" | "completed";
  assignee?: { _id: string; username: string; name: string; profileImage?: string } | null;
  dueDate?: string;
  location?: { lat?: number; lng?: number };
};

type Tab = "mine" | "feed" | "companions" | "tasks";

export default function Quests() {
  const auth = useAuth();
  const [searchParams] = useSearchParams();

  const urlTab = (searchParams.get("tab") || "mine") as Tab;
  const highlightQuestId = searchParams.get("highlight") || "";
  const focusTaskId = searchParams.get("task") || "";
  const urlProject = searchParams.get("project") || "";

  const authId = (auth.user as any)?._id || (auth.user as any)?.id;

  const token = useMemo(
    () => auth.accessToken ?? localStorage.getItem("token") ?? "",
    [auth.accessToken]
  );
  const headers = { Authorization: `Bearer ${token}` };

  const [tab, setTab] = useState<Tab>(
    ["mine", "feed", "companions", "tasks"].includes(urlTab) ? urlTab : "mine"
  );
  const [quests, setQuests] = useState<Quest[]>([]);
  const [feed, setFeed] = useState<Quest[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [newQuestTitle, setNewQuestTitle] = useState("");

  const safeJson = async (r: Response) => {
    try { return await r.json(); } catch { return { body: null }; }
  };

  const loadMine = async () => {
    const r = await fetch(`${API_URL}/quests`, { headers });
    const j = await safeJson(r);
    setQuests(j.body || []);
  };
  const loadFeed = async () => {
    const r = await fetch(`${API_URL}/quests/feed`, { headers });
    const j = await safeJson(r);
    setFeed(j.body || []);
  };

  const loadCompanions = async () => {
    const r = await fetch(`${API_URL}/companions/mine`, { headers });
    if (!r.ok) { setCompanions([]); return; }
    const j = await safeJson(r);
    setCompanions(j.body?.companions || []);
  };

  useEffect(() => { if (token) loadMine(); }, [token]);
  useEffect(() => {
    if (!token) return;
    if (tab === "feed") loadFeed();
    if (tab === "companions") loadCompanions();
  }, [tab, token]);

  // scroll
  useEffect(() => {
    if (!highlightQuestId) return;
    const el = document.getElementById(`quest-${highlightQuestId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("pulse-highlight");
    const t = setTimeout(() => el.classList.remove("pulse-highlight"), 2000);
    return () => clearTimeout(t);
  }, [highlightQuestId, quests, feed, tab]);

  // Quests: CRUD básico 
  const handleCreateQuest = async () => {
    if (!newQuestTitle.trim()) return;
    const res = await fetch(`${API_URL}/quests`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ title: newQuestTitle }),
    });
    if (!res.ok) {
      const j = await safeJson(res);
      alert(j.body?.error || "No se pudo crear");
      return;
    }
    setNewQuestTitle("");
    loadMine();
  };

  const like = async (id: string) => {
    const r = await fetch(`${API_URL}/quests/${id}/like`, { method: "POST", headers });
    if (!r.ok) alert("No se pudo dar like");
    tab === "mine" ? loadMine() : loadFeed();
  };
  const dislike = async (id: string) => {
    const r = await fetch(`${API_URL}/quests/${id}/dislike`, { method: "POST", headers });
    if (!r.ok) alert("No se pudo dar dislike");
    tab === "mine" ? loadMine() : loadFeed();
  };
  const addComment = async (id: string, text: string) => {
    if (!text.trim()) return;
    const r = await fetch(`${API_URL}/quests/${id}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ text }),
    });
    if (!r.ok) alert("No se pudo comentar");
    tab === "mine" ? loadMine() : loadFeed();
  };
  const removeCompanion = async (id: string) => {
    if (!confirm("¿Eliminar compañero?")) return;
    const r = await fetch(`${API_URL}/companions/${id}`, { method: "DELETE", headers });
    if (!r.ok) alert("No se pudo eliminar");
    loadCompanions(); loadFeed();
  };
  const deleteQuest = async (id: string) => {
    if (!confirm("¿Eliminar este quest?")) return;
    const res = await fetch(`${API_URL}/quests/${id}`, { method: "DELETE", headers });
    if (!res.ok) {
      const j = await safeJson(res);
      alert(j.body?.error || "No se pudo eliminar");
      return;
    }
    loadMine();
  };

  const renderQuest = (q: Quest, canDelete: boolean) => {
    let commentInput = "";
    return (
      <div id={`quest-${q._id}`} key={q._id} className="quest-card">
        <h4>{q.title}</h4>
        <p><strong>By:</strong> {q.username}</p>

        <div className="reactions">
          <button className="btn" onClick={() => like(q._id)}>👍 Like ({q.likes})</button>
          <button className="btn" onClick={() => dislike(q._id)}>👎 Dislike ({q.dislikes})</button>
          {canDelete && <button className="btn btn-danger" onClick={() => deleteQuest(q._id)}>🗑 Delete Quest</button>}
        </div>

        <div className="comments">
          <h5>Comments:</h5>
          <ul>{q.comments?.map((c, i) => <li key={i}>{c.text}</li>)}</ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addComment(q._id, commentInput);
              (e.target as HTMLFormElement).reset();
            }}
          >
            <input
              className="input"
              name="comment"
              placeholder="Add comment..."
              onChange={(e) => (commentInput = e.target.value)}
            />
            <button className="btn btn-primary" type="submit">Comment</button>
          </form>
        </div>
      </div>
    );
  };

  // Proyectos/Tareas
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("low");
  const [assignee, setAssignee] = useState<string>("");
  const [dueDate, setDueDate] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);

  const headersFetch = headers;

  const loadProjects = async () => {
    const r = await fetch(`${API_URL}/projects`, { headers: headersFetch });
    const j = await safeJson(r);
    const list: Project[] = j.body || [];
    setProjects(list);

    if (urlProject && list.some((p) => p._id === urlProject)) setProjectId(urlProject);
    else if (!projectId && list.length) setProjectId(list[0]._id);
  };
  const loadTasks = async (pid: string) => {
    if (!pid) { setTasks([]); return; }
    const r = await fetch(`${API_URL}/tasks?projectId=${pid}`, { headers: headersFetch });
    const j = await safeJson(r);
    setTasks(j.body || []);
  };
  const reload = async () => {
    await loadProjects();
    if (projectId) await loadTasks(projectId);
  };
  useEffect(() => { if (token) reload(); }, [token]); // eslint-disable-line
  useEffect(() => { if (token && projectId) loadTasks(projectId); }, [projectId, token]); // eslint-disable-line

  // Scroll  task
  useEffect(() => {
    if (!focusTaskId) return;
    const el = document.getElementById(`task-${focusTaskId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("pulse-highlight");
    const t = setTimeout(() => el.classList.remove("pulse-highlight"), 2000);
    return () => clearTimeout(t);
  }, [focusTaskId, tasks]);

  const createQuickProject = async (nameInput?: string) => {
    const name = nameInput ?? window.prompt("Nombre del proyecto:");
    if (!name || !name.trim()) return;
    const res = await fetch(`${API_URL}/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headersFetch },
      body: JSON.stringify({ name: name.trim() }),
    });
    if (!res.ok) {
      const j = await safeJson(res);
      alert(j.body?.error || "No se pudo crear el proyecto");
      return;
    }
    const created = await safeJson(res);
    await loadProjects();
    setProjectId(created.body?._id || "");
  };

  const createTask = async () => {
    if (!projectId) { alert("Debes crear/seleccionar un proyecto."); return; }
    if (!title.trim()) { alert("El título es obligatorio."); return; }

    const body: any = {
      projectId,
      title: title.trim(),
      description,
      priority,
      assignee: assignee || null,
      dueDate: dueDate || null,
    };
    if (lat && lng) {
      const la = parseFloat(lat);
      const ln = parseFloat(lng);
      if (Number.isNaN(la) || Number.isNaN(ln)) {
        alert("Lat/Lng inválidos. Ej: -12.05, -77.04");
        return;
      }
      body.location = { lat: la, lng: ln };
    }

    const res = await fetch(`${API_URL}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headersFetch },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const j = await safeJson(res);
      alert(j.body?.error || "No se pudo crear la tarea");
      return;
    }
    setTitle(""); setDescription(""); setPriority("low"); setAssignee(""); setDueDate(""); setLat(""); setLng("");
    loadTasks(projectId);
  };

  const setStatus = async (id: string, status: Task["status"]) => {
    const r = await fetch(`${API_URL}/tasks/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...headersFetch },
      body: JSON.stringify({ status }),
    });
    if (!r.ok) {
      const j = await safeJson(r);
      alert(j.body?.error || "No se pudo cambiar el estado");
      return;
    }
    loadTasks(projectId);
  };

  const reassign = async (id: string, who: string) => {
    const r = await fetch(`${API_URL}/tasks/${id}/reassign`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...headersFetch },
      body: JSON.stringify({ assignee: who || null }),
    });
    if (!r.ok) {
      const j = await safeJson(r);
      alert(j.body?.error || "No se pudo reasignar");
      return;
    }
    loadTasks(projectId);
  };

  const removeTask = async (id: string) => {
    if (!window.confirm("¿Eliminar tarea?")) return;
    const r = await fetch(`${API_URL}/tasks/${id}`, { method: "DELETE", headers: headersFetch });
    if (!r.ok) {
      const j = await safeJson(r);
      alert(j.body?.error || "No se pudo eliminar");
      return;
    }
    loadTasks(projectId);
  };

  const completed = tasks.filter((t) => t.status === "completed").length;
  const pending = tasks.filter((t) => t.status !== "completed").length;
  const byPriority = {
    high: tasks.filter((t) => t.priority === "high").length,
    medium: tasks.filter((t) => t.priority === "medium").length,
    low: tasks.filter((t) => t.priority === "low").length,
  };
  const byAssigneeMap = tasks.reduce<Record<string, number>>((acc, t) => {
    const key = t.assignee?.username || "—";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="quests-container">
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <button className={tab === "mine" ? "tab active" : "tab"} onClick={() => setTab("mine")}>Mis quests</button>
        <button className={tab === "feed" ? "tab active" : "tab"} onClick={() => setTab("feed")}>Amigos (quests)</button>
        <button className={tab === "companions" ? "tab active" : "tab"} onClick={() => setTab("companions")}>Amigos</button>
        <button className={tab === "tasks" ? "tab active" : "tab"} onClick={() => setTab("tasks")}>Proyectos / Tareas</button>
      </div>

      {tab === "mine" && (
        <>
          <div className="quest-form">
            <h3>Create a New Quest</h3>
            <input className="input" placeholder="Title" value={newQuestTitle} onChange={(e) => setNewQuestTitle(e.target.value)} />
            <button className="btn btn-primary" onClick={handleCreateQuest}>Create</button>
          </div>
          {quests.length === 0 ? <p>No quests found.</p> : quests.map((q) => renderQuest(q, true))}
        </>
      )}

      {tab === "feed" && (
        <>{feed.length === 0 ? <p>No hay quests de tus amigos aún.</p> : feed.map((q) => renderQuest(q, String(q.idUser) === String(authId)))}</>
      )}

      {tab === "companions" && (
        <div className="companions-list">
          {companions.length === 0 ? (
            <p>No tienes amigos todavía.</p>
          ) : (
            companions.map((c) => (
              <div key={c._id} className="companion-item">
                <img
                  src={c.profileImage || "https://via.placeholder.com/40"}
                  alt={c.username}
                  style={{ width: 40, height: 40, borderRadius: "50%" }}
                />
                <div style={{ flex: 1, marginLeft: 8 }}>
                  <div><strong>{c.name}</strong> @{c.username}</div>
                </div>
                <button className="btn btn-danger" onClick={() => removeCompanion(c._id)}>Eliminar</button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "tasks" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div className="quest-card">
            <h3>Proyecto</h3>
            <div className="row gap-8 wrap">
              <input
                className="input"
                placeholder="Nombre del proyecto"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    createQuickProject((e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).value = "";
                  }
                }}
              />
              <button className="btn btn-primary" onClick={() => createQuickProject()}>
                Crear
              </button>
              <select className="select" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {projects.length === 0 && <option value="">(sin proyectos)</option>}
                {projects.map((p) => (<option key={p._id} value={p._id}>{p.name}</option>))}
              </select>
            </div>
          </div>

          <div className="quest-card">
            <h3>Crear Tarea</h3>
            <div className="grid-col gap-8">
              <input className="input" placeholder="Título *" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!projectId}/>
              <textarea className="textarea" placeholder="Descripción" value={description} onChange={(e) => setDescription(e.target.value)} disabled={!projectId} />
              <div className="row gap-8 wrap">
                <select className="select" value={priority} onChange={(e) => setPriority(e.target.value as any)} disabled={!projectId}>
                  <option value="low">Prioridad baja</option>
                  <option value="medium">Prioridad media</option>
                  <option value="high">Prioridad alta</option>
                </select>
                <select className="select" value={assignee} onChange={(e) => setAssignee(e.target.value)} disabled={!projectId}>
                  <option value="">Sin responsable</option>
                  <option value={authId}>Yo ({auth.user?.username})</option>
                  {companions.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} (@{c.username})
                    </option>
                  ))}
                </select>
                <div className="grid-col" style={{ minWidth: 220 }}>
                  <label className="small muted" htmlFor="deadline">Deadline (fecha límite)</label>
                  <input id="deadline" className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} disabled={!projectId}/>
                </div>
              </div>
              <div className="row gap-8">
                <input className="input" placeholder="Latitud (opcional)" value={lat} onChange={(e) => setLat(e.target.value)} disabled={!projectId}/>
                <input className="input" placeholder="Longitud (opcional)" value={lng} onChange={(e) => setLng(e.target.value)} disabled={!projectId}/>
              </div>
              <button className="btn btn-primary" onClick={createTask} disabled={!projectId}>
                Crear
              </button>
            </div>
          </div>

          <div className="quest-card">
            <h3>Progreso del proyecto</h3>
            <div style={{ marginBottom: 8 }}>
              Completadas: <strong>{completed}</strong> — Pendientes: <strong>{pending}</strong>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <h4>Por prioridad</h4>
                {(["high", "medium", "low"] as const).map((p) => {
                  const label = p === "high" ? "High" : p === "medium" ? "Medium" : "Low";
                  const max = Math.max(1, tasks.length);
                  const pct = Math.round(((byPriority[p] || 0) / max) * 100);
                  return (
                    <div key={p} style={{ margin: "8px 0" }}>
                      <div style={{ fontSize: 12 }}>{label} ({byPriority[p] || 0})</div>
                      <div style={{ width: "100%", height: 8, background: "#eee", borderRadius: 4 }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: "#2d6cdf", borderRadius: 4 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div>
                <h4>Por responsable</h4>
                {Object.entries(byAssigneeMap).map(([user, count]) => {
                  const max = Math.max(1, tasks.length);
                  const pct = Math.round((count / max) * 100);
                  return (
                    <div key={user} style={{ margin: "8px 0" }}>
                      <div style={{ fontSize: 12 }}>{user} ({count})</div>
                      <div style={{ width: "100%", height: 8, background: "#eee", borderRadius: 4 }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: "#10b981", borderRadius: 4 }} />
                      </div>
                    </div>
                  );
                })}
                {Object.keys(byAssigneeMap).length === 0 && <div style={{ fontSize: 12, color: "#888" }}>—</div>}
              </div>
            </div>
          </div>

          <div className="quest-card">
            <h3>Tareas</h3>
            {(!tasks || tasks.length === 0) ? (
              <p>Sin tareas.</p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {tasks.map((t) => (
                  <div id={`task-${t._id}`} key={t._id} style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <div>
                        <strong>{t.title}</strong>{" "}
                        <span style={{ fontSize: 12, color: "#666" }}>
                          — {t.priority.toUpperCase()} — {t.status.replace("_", " ")}
                        </span>
                        {t.assignee && (
                          <div style={{ fontSize: 12, color: "#666" }}>
                            Responsable: {t.assignee.name} (@{t.assignee.username})
                          </div>
                        )}
                        {t.dueDate && (
                          <div style={{ fontSize: 12, color: "#666" }}>
                            Vence: {new Date(t.dueDate).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        <select className="select" value={t.status} onChange={(e) => setStatus(t._id, e.target.value as Task["status"])}>
                          <option value="pending">Pendiente</option>
                          <option value="in_progress">En progreso</option>
                          <option value="completed">Completada</option>
                        </select>
                        <select className="select" value={t.assignee?._id || ""} onChange={(e) => reassign(t._id, e.target.value)}>
                          <option value="">Sin responsable</option>
                          <option value={authId}>Yo ({auth.user?.username})</option>
                          {companions.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name} (@{c.username})
                            </option>
                          ))}
                        </select>
                        <button className="btn btn-danger" onClick={() => removeTask(t._id)}>Eliminar</button>
                      </div>
                    </div>
                    {t.description && <div style={{ marginTop: 8, color: "#374151" }}>{t.description}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
