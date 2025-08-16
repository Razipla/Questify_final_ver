const router = require("express").Router();
const mongoose = require("mongoose");
const Quest = require("../schema/quest");
const Notification = require("../schema/notification");
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");
const protect = require("../Auth/authenticate");
const { getIO } = require("../utils/io");

// Mis quests 
router.get("/", protect, async (req, res) => {
  try {
    const quests = await Quest.find({ idUser: req.user.id }).sort({ _id: -1 });
    return res.status(200).json(jsonResponse(200, quests.map(toPublicQuest)));
  } catch (e) {
    console.error("GET /quests error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error obteniendo quests" }));
  }
});

// Feed de amigos (solo quests de amigos aceptados)
router.get("/feed", protect, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select("companions").lean();
    const companionIds = (me?.companions || []).map(String);
    if (companionIds.length === 0) {
      return res.status(200).json(jsonResponse(200, []));
    }
    const quests = await Quest.find({ idUser: { $in: companionIds } }).sort({ _id: -1 });
    return res.status(200).json(jsonResponse(200, quests.map(toPublicQuest)));

  } catch (e) {
    console.error("GET /quests/feed error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error obteniendo feed" }));
  }
});


router.get("/friends", protect, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select("companions").lean();
    const companionIds = (me?.companions || []).map(String);
    const quests = await Quest.find({ idUser: { $in: companionIds } }).sort({ _id: -1 });
    return res.status(200).json(jsonResponse(200, quests));
  } catch (e) {
    console.error("GET /quests/friends error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error obteniendo feed" }));
  }
});

// Crear quest 
router.post("/", protect, async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json(jsonResponse(400, { error: "Título requerido" }));
    }

    const quest = await Quest.create({
      idUser: new mongoose.Types.ObjectId(req.user.id),
      username: req.user.username,
      title: String(title).trim(),
    });

    const notif = await Notification.create({
      user: req.user.id,
      type: "quest",
      title: "Quest creada",
      message: `Creaste el quest: "${quest.title}"`,
      meta: { questId: quest._id.toString() },
    });

    const io = getIO();
    if (io) io.to(`user:${req.user.id}`).emit("notification", notif);

    return res.status(200).json(jsonResponse(200, quest));
  } catch (e) {
    console.error("POST /quests error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error creando quest" }));
  }
});

// Helper: ¿user puede interactuar?
async function canInteractWithQuest(quest, requesterId) {
  if (!quest) return false;
  if (String(quest.idUser) === String(requesterId)) return true;
  const owner = await User.findById(quest.idUser).select("companions").lean();
  return owner?.companions?.map(String).includes(String(requesterId));
  
}
function toPublicQuest(q) {
  const obj = q.toObject ? q.toObject() : q;
  obj.likes = Array.isArray(q.likesBy) ? q.likesBy.length : 0;
  obj.dislikes = Array.isArray(q.dislikesBy) ? q.dislikesBy.length : 0;
  delete obj.likesBy;
  delete obj.dislikesBy;
  return obj;
}
// Comentar quest
router.post("/:id/comment", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json(jsonResponse(400, { error: "ID inválido" }));
    }
    const quest = await Quest.findById(id);
    if (!quest) return res.status(404).json(jsonResponse(404, { error: "Quest no encontrado" }));

    const ok = await canInteractWithQuest(quest, req.user.id);
    if (!ok) return res.status(403).json(jsonResponse(403, { error: "Sin permiso" }));

    quest.comments.push({ text, createdAt: new Date() });
    await quest.save();

    const notif = await Notification.create({
      user: quest.idUser,
      type: "quest_commented",
      title: "Nuevo comentario",
      message: `${req.user.username} comentó en tu quest "${quest.title}"`,
      meta: { questId: quest._id.toString() },
    });

    const io = getIO();
    if (io) io.to(`user:${quest.idUser}`).emit("notification", notif);

    return res.status(200).json(jsonResponse(200, quest));
  } catch (e) {
    console.error("POST /quests/:id/comment error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error al comentar" }));
  }
});

// Like
router.post("/:id/like", protect, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json(jsonResponse(400, { error: "ID inválido" }));
    }
    const quest = await Quest.findById(id);
    if (!quest) return res.status(404).json(jsonResponse(404, { error: "Quest no encontrado" }));

    const ok = await canInteractWithQuest(quest, req.user.id);
    if (!ok) return res.status(403).json(jsonResponse(403, { error: "Sin permiso" }));

    const me = String(req.user.id);
    const hadLike = (quest.likesBy || []).map(String).includes(me);
    const hadDislike = (quest.dislikesBy || []).map(String).includes(me);

    if (hadLike) {
      // Quitar like (toggle off)
      quest.likesBy.pull(req.user.id);
    } else {
      // Poner like
      quest.likesBy.addToSet(req.user.id);
      // y si tenía dislike, lo quitah
      if (hadDislike) quest.dislikesBy.pull(req.user.id);

      // Notificar solo si es un like nuevo (no cuando se quita)
      if (String(quest.idUser) !== me) {
        await Notification.create({
          user: quest.idUser,
          type: "quest_liked",
          title: "Nuevo like",
          message: `${req.user.username} dio like a tu quest "${quest.title}"`,
          meta: { questId: quest._id.toString() },
        });
      }
    }

    await quest.save();
    return res.status(200).json(jsonResponse(200, toPublicQuest(quest)));
  } catch (e) {
    console.error("POST /quests/:id/like error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error en like" }));
  }
});

// Dislike
router.post("/:id/dislike", protect, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json(jsonResponse(400, { error: "ID inválido" }));
    }
    const quest = await Quest.findById(id);
    if (!quest) return res.status(404).json(jsonResponse(404, { error: "Quest no encontrado" }));

    const ok = await canInteractWithQuest(quest, req.user.id);
    if (!ok) return res.status(403).json(jsonResponse(403, { error: "Sin permiso" }));

    const me = String(req.user.id);
    const hadLike = (quest.likesBy || []).map(String).includes(me);
    const hadDislike = (quest.dislikesBy || []).map(String).includes(me);

    if (hadDislike) {
      //  Quitar dislike (toggle off)
      quest.dislikesBy.pull(req.user.id);
    } else {
      //  Poner dislike
      quest.dislikesBy.addToSet(req.user.id);
      // si tenía like, se lo quitamos
      if (hadLike) quest.likesBy.pull(req.user.id);

      // Notificar sllo si es un dislike nuevo (no cuando se quita)
      if (String(quest.idUser) !== me) {
        await Notification.create({
          user: quest.idUser,
          type: "quest_disliked",
          title: "Nuevo dislike",
          message: `${req.user.username} marcó dislike en tu quest "${quest.title}"`,
          meta: { questId: quest._id.toString() },
        });
      }
    }

    await quest.save();
    return res.status(200).json(jsonResponse(200, toPublicQuest(quest)));
  } catch (e) {
    console.error("POST /quests/:id/dislike error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error en dislike" }));
  }
});

// Eliminar quest (solo dueño)
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json(jsonResponse(400, { error: "ID inválido" }));
    }
    const q = await Quest.findOne({ _id: id, idUser: req.user.id });
    if (!q) {
      return res
        .status(404)
        .json(jsonResponse(404, { error: "Quest no encontrada o no eres el propietario" }));
    }
    await q.deleteOne();
    return res.json(jsonResponse(200, { ok: true }));
  } catch (e) {
    console.error("DELETE /quests/:id error:", e);
    return res.status(500).json(jsonResponse(500, { error: "No se pudo eliminar" }));
  }
});

module.exports = router;
