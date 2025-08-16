const router = require("express").Router();
const mongoose = require("mongoose");
const Room = require("../schema/room");
const { jsonResponse } = require("../lib/jsonResponse");

router.post("/", async (req, res) => {
  try {
    const me = req.user?.id;
    const { participantId } = req.body;

    if (!me || !participantId) {
      return res
        .status(400)
        .json({ ok: false, message: "Both participantId and authenticated user ID are required" });
    }
    if (!mongoose.isValidObjectId(me) || !mongoose.isValidObjectId(participantId)) {
      return res.status(400).json({ ok: false, message: "Bad ids" });
    }

    const pair = [String(me), String(participantId)].sort();
    const roomId = `${pair[0]}_${pair[1]}`;

    let room = await Room.findOne({ roomId });
    if (!room) {
      room = await Room.create({ participants: pair, roomId });
    }

    return res.status(200).json(jsonResponse(200, room));
  } catch (e) {
    console.error(" room create error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error creating room" }));
  }
});

router.get("/:roomId", async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId });
    if (!room) return res.status(404).json(jsonResponse(404, { error: "Sala no encontrada" }));
    return res.status(200).json(jsonResponse(200, room));
  } catch (e) {
    console.error(" room get error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error" }));
  }
});

module.exports = router;
