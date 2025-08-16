// back-end/routes/companions.js
const router = require("express").Router();
const authenticate = require("../Auth/authenticate");
const Notification = require("../schema/notification");
const CompanionRequest = require("../schema/companionRequest");
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");

// Crear solicitud de compañero
// POST /api/companions/requests { to: <userId> }
router.post("/requests", authenticate, async (req, res) => {
  try {
    const { to } = req.body;
    const me = String(req.user.id);

    if (!to) return res.status(400).json(jsonResponse(400, { error: "Datos inválidos" }));
    if (String(to) === me) {
      return res.status(400).json(jsonResponse(400, { error: "No puedes invitarte a ti mismo" }));
    }

    const toUser = await User.findById(to).lean();
    if (!toUser) {
      return res.status(404).json(jsonResponse(404, { error: "Usuario no encontrado" }));
    }

    // Si ya hay una pendiente, devolver 409
    const already = await CompanionRequest.findOne({
      requester: me,
      recipient: to,
      status: "pending",
    }).lean();
    if (already) {
      return res.status(409).json(jsonResponse(409, { error: "Solicitud ya enviada" }));
    }

    const doc = await CompanionRequest.create({
      requester: me,
      recipient: to,
      status: "pending",
    });

    await Notification.create({
      user: to,
      type: "companion_request",
      title: "Nueva solicitud de compañero",
      message: `@${req.user.username} quiere ser tu compañero`,
      meta: { requestId: String(doc._id), from: me, fromUsername: req.user.username },
      read: false,
    });

    return res.status(201).json(jsonResponse(201, { id: String(doc._id) }));
  } catch (e) {
    if (e?.code === 11000) {
      return res.status(409).json(jsonResponse(409, { error: "Solicitud ya enviada" }));
    }
    console.error("POST /companions/requests error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error creando solicitud" }));
  }
});

// Aceptar solicitud
router.post("/requests/:id/accept", authenticate, async (req, res) => {
  try {
    const reqDoc = await CompanionRequest.findById(req.params.id);
    if (!reqDoc || String(reqDoc.recipient) !== String(req.user.id)) {
      return res.status(404).json(jsonResponse(404, { error: "Solicitud no encontrada" }));
    }
    if (reqDoc.status !== "pending") {
      return res.status(400).json(jsonResponse(400, { error: "Solicitud no vigente" }));
    }

    reqDoc.status = "accepted";
    await reqDoc.save();

    // Vincular ambos usuarios
    await User.updateOne(
      { _id: reqDoc.recipient, companions: { $ne: reqDoc.requester } },
      { $push: { companions: reqDoc.requester } }
    );
    await User.updateOne(
      { _id: reqDoc.requester, companions: { $ne: reqDoc.recipient } },
      { $push: { companions: reqDoc.recipient } }
    );

    await Notification.create({
      user: reqDoc.requester,
      type: "companion_accepted",
      title: "Solicitud aceptada",
      message: `@${req.user.username} aceptó tu solicitud`,
      meta: { requestId: String(reqDoc._id), by: req.user.id, byUsername: req.user.username },
      read: false,
    });

    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("accept error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error al aceptar" }));
  }
});

// Rechazar solicitud
router.post("/requests/:id/reject", authenticate, async (req, res) => {
  try {
    const reqDoc = await CompanionRequest.findById(req.params.id);
    if (!reqDoc || String(reqDoc.recipient) !== String(req.user.id)) {
      return res.status(404).json(jsonResponse(404, { error: "Solicitud no encontrada" }));
    }
    if (reqDoc.status !== "pending") {
      return res.status(400).json(jsonResponse(400, { error: "Solicitud no vigente" }));
    }

    reqDoc.status = "rejected";
    await reqDoc.save();

    await Notification.create({
      user: reqDoc.requester,
      type: "companion_rejected",
      title: "Solicitud rechazada",
      message: `@${req.user.username} rechazó tu solicitud`,
      meta: { requestId: String(reqDoc._id), by: req.user.id, byUsername: req.user.username },
      read: false,
    });

    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("reject error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error al rechazar" }));
  }
});

// Mis compañeros (aceptados)
router.get("/mine", authenticate, async (req, res) => {
  const me = await User.findById(req.user.id)
    .populate({ path: "companions", select: "username name profileImage" })
    .lean();
  return res.status(200).json(jsonResponse(200, { companions: me?.companions || [] }));
});

// Eliminar compañero
router.delete("/:id", authenticate, async (req, res) => {
  try {
    const otherId = req.params.id;
    await User.updateOne({ _id: req.user.id }, { $pull: { companions: otherId } });
    await User.updateOne({ _id: otherId }, { $pull: { companions: req.user.id } });
    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("delete companion error:", e);
    return res.status(500).json(jsonResponse(500, { error: "No se pudo eliminar" }));
  }
});

module.exports = router;
