const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "exams",
    },
    report: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "reports",
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    meta: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

// Prevent duplicates for the same user/type/exam/report combo
notificationSchema.index(
  { user: 1, type: 1, exam: 1, report: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("notifications", notificationSchema);

