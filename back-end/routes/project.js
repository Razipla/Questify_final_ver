const router = require("express").Router();
const Project = require("../schema/project");
const Task = require("../schema/task");              
const { jsonResponse } = require("../lib/jsonResponse");


router.get("/", async (req, res) => {
  const me = req.user.id;
  const projects = await Project.find({ $or: [{ owner: me }, { members: me }] })
    .sort({ createdAt: -1 })
    .lean();
  return res.json(jsonResponse(200, projects));
});


router.post("/", async (req, res) => {
  const { name, description } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json(jsonResponse(400, { error: "name requerido" }));
  }
  const doc = await Project.create({
    name: String(name).trim(),
    description: description || "",
    owner: req.user.id,
    members: [],
  });
  return res.status(201).json(jsonResponse(201, doc));
});


router.patch("/:id/members", async (req, res) => {
  const { add = [], remove = [] } = req.body || {};
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json(jsonResponse(404, { error: "Proyecto no existe" }));
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json(jsonResponse(403, { error: "No autorizado" }));
  }
  if (Array.isArray(add) && add.length) {
    await Project.updateOne({ _id: project._id }, { $addToSet: { members: { $each: add } } });
  }
  if (Array.isArray(remove) && remove.length) {
    await Project.updateOne({ _id: project._id }, { $pull: { members: { $in: remove } } });
  }
  const updated = await Project.findById(project._id).lean();
  return res.json(jsonResponse(200, updated));
});
 
router.delete("/:id", async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json(jsonResponse(404, { error: "Proyecto no existe" }));
  if (String(project.owner) !== String(req.user.id)) {
    return res.status(403).json(jsonResponse(403, { error: "No autorizado" }));
  }

  // borrar tareas del proyecto
  await Task.deleteMany({ project: project._id });
  // borrar proyecto
  await Project.deleteOne({ _id: project._id });

  return res.json(jsonResponse(200, { ok: true }));
});

module.exports = router;
