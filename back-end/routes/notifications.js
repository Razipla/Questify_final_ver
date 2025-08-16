const router = require("express").Router();
const Notification = require("../schema/notification");
const { jsonResponse } = require("../lib/jsonResponse");

router.get("/", async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || "20", 10)));
    const items = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    const unread = await Notification.countDocuments({ user: req.user.id, read: false });
    return res.json(jsonResponse(200, { items, unread }));
  } catch (e) {
    console.error("notifications list error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error obteniendo notificaciones" }));
  }
});

// marca como leídas y elimina
router.post("/read-all", async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id }, { $set: { read: true } });
    await Notification.deleteMany({ user: req.user.id }); // ✅ las eliminamos
    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("notifications read-all error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error marcando como leídas" }));
  }
});

//  marca y elimina una
router.patch("/:id/read", async (req, res) => {
  try {
    const n = await Notification.findOne({ _id: req.params.id, user: req.user.id });
    if (!n) return res.status(404).json(jsonResponse(404, { error: "No encontrada" }));
    n.read = true;
    await n.save();
    await Notification.deleteOne({ _id: n._id }); // ✅ eliminar
    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("notification read one error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error marcando la notificación" }));
  }
});

// eliminar directa (opcional)
router.delete("/:id", async (req, res) => {
  try {
    await Notification.deleteOne({ _id: req.params.id, user: req.user.id });
    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("notification delete error:", e);
    return res.status(500).json(jsonResponse(500, { error: "No se pudo eliminar" }));
  }
});

module.exports = router;
