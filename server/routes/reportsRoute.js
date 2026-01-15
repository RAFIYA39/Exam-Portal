const authMiddleware = require("../middlewares/authMiddleware");
const Exam = require("../models/examModel");
const User = require("../models/userModel");
const Report = require("../models/reportModel");
const Notification = require("../models/notificationModel");
const router = require("express").Router();

// add report

router.post("/add-report", authMiddleware, async (req, res) => {
  try {
    const newReport = new Report({
      ...req.body,
      user: req.userId,
    });
    await newReport.save();
    // Notify user results are available (non-blocking)
    setImmediate(async () => {
      try {
        await Notification.create({
          user: req.userId,
          type: "RESULT_AVAILABLE",
          title: "Result available",
          message: "Your exam result is now available.",
          exam: req.body.exam,
          report: newReport._id,
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error("RESULT_AVAILABLE notification error:", e.message);
      }
    });
    res.send({
      message: "Attempt added successfully",
      success: true,
    });
  } catch (error) {
    res.status(500).send({
      message: error.message,
      data: error,
      success: false,
    });
  }
});

// get all reports

router.post("/get-all-reports", authMiddleware, async (req, res) => {
  try {
    const { examName, userName } = req.body;

    const exams = await Exam.find({
      name: {
        $regex: examName,
      },
    });

    const matchedExamIds = exams.map((exam) => exam._id);

    const users = await User.find({
      name: {
        $regex: userName,
      },
    });

    const matchedUserIds = users.map((user) => user._id);

    const reports = await Report.find({
      exam: {
        $in: matchedExamIds,
      },
      user: {
        $in: matchedUserIds,
      },
    })
      .populate("exam")
      .populate("user")
      .sort({ createdAt: -1 });
    res.send({
      message: "Attempts fetched successfully",
      data: reports,
      success: true,
    });
  } catch (error) {
    res.status(500).send({
      message: error.message,
      data: error,
      success: false,
    });
  }
});

// get all reports by user
router.post("/get-all-reports-by-user", authMiddleware, async (req, res) => {
  try {
    const reports = await Report.find({ user: req.userId })
      .populate("exam")
      .populate("user")
      .sort({ createdAt: -1 });
    res.send({
      message: "Attempts fetched successfully",
      data: reports,
      success: true,
    });
  } catch (error) {
    res.status(500).send({
      message: error.message,
      data: error,
      success: false,
    });
  }
});

// check if user already attempted an exam
router.post("/check-exam-attempt", authMiddleware, async (req, res) => {
  try {
    const { examId } = req.body;

    const existingReport = await Report.findOne({
      exam: examId,
      user: req.userId,
    });

    if (existingReport) {
      return res.send({
        success: true,
        attempted: true,
      });
    }

    res.send({
      success: true,
      attempted: false,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
});


module.exports = router;