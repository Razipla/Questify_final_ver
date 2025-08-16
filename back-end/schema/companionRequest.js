const mongoose = require("mongoose");

const CompanionRequestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
      required: true,
    },
  },
  { timestamps: true }
);

// Evitar múltiples solicitudes pendientes entre el mismo par
CompanionRequestSchema.index(
  { requester: 1, recipient: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);

module.exports =
  mongoose.models.CompanionRequest ||
  mongoose.model("CompanionRequest", CompanionRequestSchema);
