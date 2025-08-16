const router = require("express").Router();
const Task = require("../schema/task");
const Project = require("../schema/project");
const Notification = require("../schema/notification");
const { jsonResponse } = require("../lib/jsonResponse");

//  Guardar el usuario debe pertenecer al proyecto (owner o miembro)
async function canAccess(projectId, userId) {
  try {
    const p = await Project.findById(projectId).lean();
    if (!p) return false;
    if (String(p.owner) === String(userId)) return true;
    return (p.members || []).some((m) => String(m) === String(userId));
  } catch {
    return false;
  }
}


router.get("/", async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json(jsonResponse(400, { error: "projectId requerido" }));
    }
    if (!(await canAccess(projectId, req.user.id))) {
      return res.status(403).json(jsonResponse(403, { error: "Sin acceso al proyecto" }));
    }

    const tasks = await Task.find({ project: projectId })
      .populate("assignee", "username name profileImage")
      .sort({ createdAt: -1 })
      .lean();
    return res.json(jsonResponse(200, tasks));
  } catch (e) {
    console.error("GET /tasks error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error listando tareas" }));
  }
});


router.post("/", async (req, res) => {
  try {
    const { projectId, title, description, priority, assignee, location, dueDate } = req.body || {};
    if (!projectId || !title || !String(title).trim()) {
      return res.status(400).json(jsonResponse(400, { error: "projectId y title son requeridos" }));
    }
    if (!(await canAccess(projectId, req.user.id))) {
      return res.status(403).json(jsonResponse(403, { error: "Sin acceso al proyecto" }));
    }

    const payload = {
      project: projectId,
      title: String(title).trim(),
      description: description || "",
      priority: priority || "low",
      createdBy: req.user.id,
    };
    if (assignee) payload.assignee = assignee;
    if (location && typeof location.lat === "number" && typeof location.lng === "number") {
      payload.location = location;
    }
    if (dueDate) payload.dueDate = new Date(dueDate);

    const task = await Task.create(payload);

    // Notificación si se asigna responsable
    if (assignee) {
      await Notification.create({
        user: assignee,
        type: "task_assigned",
        title: "Nueva tarea asignada",
        message: `Te asignaron: "${payload.title}"`,
        meta: { projectId, taskId: String(task._id) },
        read: false,
      });
    }

    return res.status(201).json(jsonResponse(201, task));
  } catch (e) {
    console.error("POST /tasks error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error creando tarea" }));
  }
});


router.put("/:id", async (req, res) => {
  try {
    const { title, description, priority, status, assignee, location, dueDate } = req.body || {};
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json(jsonResponse(404, { error: "Tarea no existe" }));
    if (!(await canAccess(task.project, req.user.id)))
      return res.status(403).json(jsonResponse(403, { error: "Sin acceso al proyecto" }));

    const prevAssignee = task.assignee ? String(task.assignee) : null;

    if (title !== undefined) task.title = String(title).trim();
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;
    if (assignee !== undefined) task.assignee = assignee || null;
    if (location !== undefined) task.location = location;
    if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;

    await task.save();
    const full = await Task.findById(task._id).populate("assignee", "username name profileImage");

    // Notificar si cambió la asignación
    const newAssignee = task.assignee ? String(task.assignee) : null;
    if (newAssignee && newAssignee !== prevAssignee) {
      await Notification.create({
        user: task.assignee,
        type: "task_assigned",
        title: "Tarea asignada",
        message: `Te asignaron: "${task.title}"`,
        meta: { projectId: String(task.project), taskId: String(task._id) },
        read: false,
      });
    }

    return res.json(jsonResponse(200, full));
  } catch (e) {
    console.error("PUT /tasks/:id error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error actualizando tarea" }));
  }
});


router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body || {};
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json(jsonResponse(404, { error: "Tarea no existe" }));
    if (!(await canAccess(task.project, req.user.id)))
      return res.status(403).json(jsonResponse(403, { error: "Sin acceso al proyecto" }));
    if (!["pending", "in_progress", "completed"].includes(status))
      return res.status(400).json(jsonResponse(400, { error: "status inválido" }));

    task.status = status;
    await task.save();
    const full = await Task.findById(task._id).populate("assignee", "username name profileImage");
    return res.json(jsonResponse(200, full));
  } catch (e) {
    console.error("PATCH /tasks/:id/status error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error cambiando estado" }));
  }
});


router.patch("/:id/reassign", async (req, res) => {
  try {
    const { assignee } = req.body || {};
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json(jsonResponse(404, { error: "Tarea no existe" }));
    if (!(await canAccess(task.project, req.user.id)))
      return res.status(403).json(jsonResponse(403, { error: "Sin acceso al proyecto" }));

    task.assignee = assignee || null;
    await task.save();
    const full = await Task.findById(task._id).populate("assignee", "username name profileImage");

    if (assignee) {
      await Notification.create({
        user: assignee,
        type: "task_assigned",
        title: "Tarea asignada",
        message: `Te asignaron: "${task.title}"`,
        meta: { projectId: String(task.project), taskId: String(task._id) },
        read: false,
      });
    }

    return res.json(jsonResponse(200, full));
  } catch (e) {
    console.error("PATCH /tasks/:id/reassign error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error reasignando tarea" }));
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json(jsonResponse(404, { error: "Tarea no existe" }));
    if (!(await canAccess(task.project, req.user.id)))
      return res.status(403).json(jsonResponse(403, { error: "Sin acceso al proyecto" }));

    await Task.deleteOne({ _id: task._id });
    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("DELETE /tasks/:id error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error eliminando tarea" }));
  }
});

module.exports = router;
