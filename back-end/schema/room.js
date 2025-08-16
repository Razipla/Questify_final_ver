const mongoose = require("mongoose");

const RoomSchema = new mongoose.Schema({
  participants: {
    type: [String],
    required: true,
    validate: [arr => arr.length === 2, "A room must have exactly 2 participants"],
  },
  roomId: {
    type: String,
    required: true,
    unique: true,
  },
});

module.exports = mongoose.model("Room", RoomSchema);
