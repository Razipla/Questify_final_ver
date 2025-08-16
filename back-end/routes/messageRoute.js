const express = require("express");
const router = express.Router();
const Message = require("../schema/message");
const { jsonResponse } = require("../lib/jsonResponse");
const protect = require("../Auth/authenticate");

// Obtener mensajes de una sala
router.get("/:roomId", protect, async (req, res) => {
  try {
    const messages = await Message.find({ roomId: req.params.roomId });
    res.status(200).json(jsonResponse(200, messages));
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json(jsonResponse(500, { error: "Error fetching messages" }));
  }
});

module.exports = router;