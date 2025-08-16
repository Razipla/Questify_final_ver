const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    priority: { type: String, enum: ["low", "medium", "high"], default: "low" },
    status: { type: String, enum: ["pending", "in_progress", "completed"], default: "pending" },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    dueDate: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Task || mongoose.model("Task", TaskSchema);
