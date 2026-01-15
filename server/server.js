const express = require("express");
const app = express();
require("dotenv").config();
app.use(express.json());
const dbConfig = require("./config/dBConfig");

const usersRoute=require("./routes/usersRoute");
const examsRoute = require("./routes/examsRoute");
const reportsRoute = require("./routes/reportsRoute");
const notificationsRoute = require("./routes/notificationsRoute");
const Exam = require("./models/examModel");
const User = require("./models/userModel");
const Notification = require("./models/notificationModel");

app.use("/api/users", usersRoute);
app.use("/api/exams", examsRoute);
app.use("/api/reports", reportsRoute);
app.use("/api/notifications", notificationsRoute);
const port = process.env.PORT || 5000;

// Background notifier: exam about to start (non-blocking)
// Runs every 60s and notifies candidates when an exam starts within next 10 minutes.
setInterval(() => {
  setImmediate(async () => {
    try {
      const now = new Date();
      const in10 = new Date(now.getTime() + 10 * 60 * 1000);
      const upcoming = await Exam.find({
        startTime: { $gte: now, $lte: in10 },
      }).select("_id name startTime");

      if (!upcoming.length) return;

      const users = await User.find({ isAdmin: false }).select("_id");
      const docs = [];

      for (const exam of upcoming) {
        for (const u of users) {
          docs.push({
            user: u._id,
            type: "EXAM_STARTING_SOON",
            title: "Exam starting soon",
            message: `${exam.name} is starting at ${new Date(exam.startTime).toLocaleString()}.`,
            exam: exam._id,
          });
        }
      }

      // Avoid duplicates via unique index; ignore duplicate insert errors
      await Notification.insertMany(docs, { ordered: false });
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("EXAM_STARTING_SOON notifier error:", e.message);
    }
  });
}, 60 * 1000);

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});