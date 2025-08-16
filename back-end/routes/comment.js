const router = require("express").Router();
const authenticate = require("../Auth/authenticate");
const Quest = require("../schema/quest");
const Notification = require("../schema/notification");

// Crear comentario en un quest
router.post("/:questId/comments", authenticate, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res
        .status(400)
        .json({ statusCode: 400, body: { error: "Comentario vacío" } });
    }

    const quest = await Quest.findById(req.params.questId);
    if (!quest) {
      return res
        .status(404)
        .json({ statusCode: 404, body: { error: "Quest no encontrado" } });
    }

    const comment = {
      user: req.user.id,
      username: req.user.username,
      text: text.trim(),
      createdAt: new Date(),
    };

    quest.comments.push(comment);
    await quest.save();

    // Notificar al dueño del quest (si no es el mismo que comenta)
    if (String(quest.user) !== String(req.user.id)) {
      await Notification.create({
        user: quest.user,
        type: "quest_commented",
        read: false,
        payload: {
          questId: quest._id,
          by: req.user.id,
          byUsername: req.user.username,
          text: comment.text,
        },
      });
    }

    return res.status(201).json({
      statusCode: 201,
      body: { comments: quest.comments },
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ statusCode: 500, body: { error: "Error al comentar" } });
  }
});

module.exports = router;
