const mongoose = require("mongoose");

const TokenSchema = new mongoose.Schema({
  token: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: "7d" } // El token expirará en 7 días
});

module.exports = mongoose.models.Token || mongoose.model("Token", TokenSchema);
