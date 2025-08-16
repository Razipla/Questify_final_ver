const mongoose = require("mongoose");

const questSchema = new mongoose.Schema({
  idUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  username: { type: String, required: true },
  title: { type: String, required: true },
    comments: [
    {
      text: String,
      createdAt: { type: Date, default: Date.now },
    },
  ],
  
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },

  // quién dio like/dislike
  likesBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
  dislikesBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
});

module.exports = mongoose.model("Quest", questSchema);
