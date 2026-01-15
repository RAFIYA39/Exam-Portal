const router = require("express").Router();
const Exam = require("../models/examModel");
const authMiddleware = require("../middlewares/authMiddleware");
const Question = require("../models/questionModel");
const User = require("../models/userModel");
const Notification = require("../models/notificationModel");

async function recomputeTotalMarks(examId) {
  const questions = await Question.find({ exam: examId }).select("marks");
  const total = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  await Exam.findByIdAndUpdate(examId, { totalMarks: total });
}

function notifyAllCandidatesNonBlocking({ type, title, message, examId }) {
  setImmediate(async () => {
    try {
      const users = await User.find({ isAdmin: false }).select("_id");
      const docs = users.map((u) => ({
        user: u._id,
        type,
        title,
        message,
        exam: examId,
      }));
      // Use ordered:false to avoid failing whole batch on duplicates
      await Notification.insertMany(docs, { ordered: false });
    } catch (e) {
      // Don't block core workflows
      // eslint-disable-next-line no-console
      console.error("notifyAllCandidatesNonBlocking error:", e.message);
    }
  });
}

// add exam

router.post("/add", authMiddleware, async (req, res) => {
    try {
        // check if exam already exists
        const examExists = await Exam.findOne({ name: req.body.name });
        if (examExists) {
            return res
                .status(200)
                .send({ message: "Exam already exists", success: false });
        }
        req.body.questions = [];
        const newExam = new Exam(req.body);
        await newExam.save();
        notifyAllCandidatesNonBlocking({
          type: "EXAM_SCHEDULED",
          title: "New exam scheduled",
          message: `${newExam.name} has been scheduled.`,
          examId: newExam._id,
        });
        res.send({
            message: "Exam added successfully",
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

// get all exams
router.post("/get-all-exams", authMiddleware, async (req, res) => {
  try {
    const exams = await Exam.find({});
    res.send({
      message: "Exams fetched successfully",
      data: exams,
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

// get exam by id
router.post("/get-exam-by-id", authMiddleware, async (req, res) => {
  try {
    const exam = await Exam.findById(req.body.examId).populate("questions");
    const currentUser = await User.findById(req.userId);
    if (!currentUser?.isAdmin) {
      const now = new Date();
      if (now < new Date(exam.startTime) || now > new Date(exam.endTime)) {
        return res.status(200).send({
          message: "Exam is not available at this time",
          success: false,
        });
      }
    }
    res.send({
      message: "Exam fetched successfully",
      data: exam,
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

// edit exam by id
router.post("/edit-exam-by-id", authMiddleware, async (req, res) => {
  try {
    await Exam.findByIdAndUpdate(req.body.examId, req.body);
    const updated = await Exam.findById(req.body.examId).select("name");
    notifyAllCandidatesNonBlocking({
      type: "EXAM_UPDATED",
      title: "Exam schedule updated",
      message: `${updated?.name || "An exam"} has been updated.`,
      examId: req.body.examId,
    });
    res.send({
      message: "Exam edited successfully",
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

// delete exam by id
router.post("/delete-exam-by-id", authMiddleware, async (req, res) => {
  try {
    await Exam.findByIdAndDelete(req.body.examId);
    res.send({
      message: "Exam deleted successfully",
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

// add question to exam

router.post("/add-question-to-exam", authMiddleware, async (req, res) => {
  try {
    // add question to Questions collection
    const newQuestion = new Question(req.body);
    const question = await newQuestion.save();

    // add question to exam
    const exam = await Exam.findById(req.body.exam);
    exam.questions.push(question._id);
    await exam.save();
    await recomputeTotalMarks(req.body.exam);
    res.send({
      message: "Question added successfully",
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

// edit question in exam
router.post("/edit-question-in-exam", authMiddleware, async (req, res) => {
  try {
    // edit question in Questions collection
    await Question.findByIdAndUpdate(req.body.questionId, req.body);
    if (req.body.exam) {
      await recomputeTotalMarks(req.body.exam);
    } else {
      const q = await Question.findById(req.body.questionId).select("exam");
      if (q?.exam) await recomputeTotalMarks(q.exam);
    }
    res.send({
      message: "Question edited successfully",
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

// delete question in exam
router.post("/delete-question-in-exam", authMiddleware, async (req, res) => {
     try {
        // delete question in Questions collection
        const deleted = await Question.findByIdAndDelete(req.body.questionId);

        // delete question in exam
        const exam = await Exam.findById(req.body.examId);
        exam.questions = exam.questions.filter(
          (question) => question._id != req.body.questionId
        );
        await exam.save();
        if (req.body.examId) await recomputeTotalMarks(req.body.examId);
        res.send({
          message: "Question deleted successfully",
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

module.exports = router;