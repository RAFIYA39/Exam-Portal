import { message } from "antd";
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { getExamById } from "../../../apicalls/exams";
import { addReport } from "../../../apicalls/reports";
import { HideLoading, ShowLoading } from "../../../redux/loaderSlice";
import Instructions from "./Instructions";
import { checkExamAttempt } from "../../../apicalls/reports";
import { verifyCredentials } from "../../../apicalls/users";
import useProctoring from "../../../hooks/useProctoring";
import ProctoringWarning from "../../../components/ProctoringWarning";

function WriteExam() {
    const [examData, setExamData] = React.useState(null);
    const [questions = [], setQuestions] = React.useState([]);
    const [selectedQuestionIndex, setSelectedQuestionIndex] = React.useState(0);
    const [selectedOptions, setSelectedOptions] = React.useState({});
    const [result = {}, setResult] = React.useState({});
    const [alreadyAttempted, setAlreadyAttempted] = useState(false);
    const params = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [view, setView] = useState("instructions");
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [timeUp, setTimeUp] = useState(false);
    const [intervalId, setIntervalId] = useState(null);
    const { user } = useSelector((state) => state.users);

    const handleAutoSubmit = () => {
        setTimeUp(true);
        clearInterval(intervalId);
        message.error("Exam auto-submitted due to multiple violations");
    };

    const {
        violations,
        showWarning,
        startProctoring,
        stopProctoring,
        dismissWarning
    } = useProctoring(2, handleAutoSubmit);

    const getExamData = async () => {
        try {
            dispatch(ShowLoading());
            const attemptResponse = await checkExamAttempt({
                examId: params.id,
            });

            if (attemptResponse.attempted) {
                message.error("You have already attempted this exam");
                navigate("/");
                dispatch(HideLoading());
                return;
            }
            const response = await getExamById({
                examId: params.id,
            });
            dispatch(HideLoading());
            if (response.success) {
                setQuestions(response.data.questions);
                setExamData(response.data);
                setSecondsLeft(response.data.duration);
            } else {
                message.error(response.message);
            }
        } catch (error) {
            dispatch(HideLoading());
            message.error(error.message);
        }
    };

    const calculateResult = async () => {
        try {
            let correctAnswers = [];
            let wrongAnswers = [];
            let obtainedMarks = 0;

            questions.forEach((question, index) => {
                if (question.correctOption === selectedOptions[index]) {
                    correctAnswers.push(question);
                    obtainedMarks += Number(question.marks) || 0;
                } else {
                    wrongAnswers.push(question);
                }
            });

            let verdict = "Pass";
            if (obtainedMarks < examData.passingMarks) {
                verdict = "Fail";
            }

            const tempResult = {
                correctAnswers,
                wrongAnswers,
                verdict,
                obtainedMarks,
            };
            setResult(tempResult);
            dispatch(ShowLoading());
            const response = await addReport({
                exam: params.id,
                result: tempResult,
                user: user._id,
            });
            dispatch(HideLoading());
            if (response.success) {
                setView("result");
            } else {
                message.error(response.message);
            }
        } catch (error) {
            dispatch(HideLoading());
            message.error(error.message);
        }
    };

    const formatTime = (totalSeconds) => {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    const startTimer = () => {
        if (intervalId) return; // prevent multiple timers

        const id = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(id);
                    setIntervalId(null);
                    setTimeUp(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        setIntervalId(id);
    };

    useEffect(() => {
        if (timeUp && view === "questions") {
            calculateResult();
        }
    }, [timeUp]);

    useEffect(() => {
        if (params.id) {
            getExamData();
        }
    }, []);

    useEffect(() => {
        if (view === "questions") {
            startProctoring();
        } else {
            stopProctoring();
        }
        
        return () => {
            stopProctoring();
        };
    }, [view, startProctoring, stopProctoring]);

    return (
        examData && (
            <div className="mt-2">
                <div className="divider"></div>
                <h1 className="text-center">{examData.name}</h1>
                <div className="divider"></div>

                {view === "instructions" && (
                    <Instructions
                        examData={examData}
                        setView={setView}
                        startTimer={startTimer}
                        verifyCredentials={verifyCredentials}
                        dispatch={dispatch}
                    />
                )}

                {view === "questions" && (
                    <div className="flex flex-col gap-2">
                        <div className="flex justify-between">
                            <h1 className="text-2xl">
                                {selectedQuestionIndex + 1} :{" "}
                                {questions[selectedQuestionIndex].name}
                            </h1>

                            <div className="flex gap-4 items-center">
                                <div className="proctoring-status">
                                    <span className="text-sm text-gray-600">
                                        🛡️ Proctoring: Active
                                    </span>
                                </div>
                                <div className="timer">
                                    <div className="flex items-center gap-2">
                                        <i className="ri-timer-line text-white"></i>
                                        <span className="text-2xl font-bold">{formatTime(secondsLeft)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            {Object.keys(questions[selectedQuestionIndex].options).map(
                                (option, index) => {
                                    return (
                                        <div
                                            className={`flex gap-2 flex-col ${selectedOptions[selectedQuestionIndex] === option
                                                ? "selected-option"
                                                : "option"
                                                }`}
                                            key={index}
                                            onClick={() => {
                                                setSelectedOptions({
                                                    ...selectedOptions,
                                                    [selectedQuestionIndex]: option,
                                                });
                                            }}
                                        >
                                            <h1 className="text-xl">
                                                {option} :{" "}
                                                {questions[selectedQuestionIndex].options[option]}
                                            </h1>
                                        </div>
                                    );
                                }
                            )}
                        </div>

                        <div className="flex justify-between">
                            {selectedQuestionIndex > 0 && (
                                <button
                                    className="primary-outlined-btn"
                                    onClick={() => {
                                        setSelectedQuestionIndex(selectedQuestionIndex - 1);
                                    }}
                                >
                                    Previous
                                </button>
                            )}

                            {selectedQuestionIndex < questions.length - 1 && (
                                <button
                                    className="primary-contained-btn"
                                    onClick={() => {
                                        setSelectedQuestionIndex(selectedQuestionIndex + 1);
                                    }}
                                >
                                    Next
                                </button>
                            )}

                            {selectedQuestionIndex === questions.length - 1 && (
                                <button
                                    className="primary-contained-btn"
                                    onClick={() => {
                                        setTimeUp(true);
                                        clearInterval(intervalId);
                                        //calculateResult();
                                    }}
                                >
                                    Submit
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {view === "result" && (
                    <div className="flex  items-center mt-2 justify-center result">
                        <div className="flex flex-col gap-2">
                            <h1 className="text-2xl">RESULT</h1>
                            <div className="divider"></div>
                            <div className="marks">
                                <h1 className="text-md">Total Marks : {examData.totalMarks}</h1>
                                <h1 className="text-md">
                                    Obtained Marks :{result.obtainedMarks}
                                </h1>
                                <h1 className="text-md">
                                    Wrong Answers : {result.wrongAnswers.length}
                                </h1>
                                <h1 className="text-md">
                                    Passing Marks : {examData.passingMarks}
                                </h1>
                                <h1 className="text-md">VERDICT :{result.verdict}</h1>

                                <div className="flex gap-2 mt-2">

                                    <button
                                        className="primary-contained-btn"
                                        onClick={() => {
                                            setView("review");
                                        }}
                                    >
                                        Review Answers
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="lottie-animation">
                            {result.verdict === "Pass" && (
                                <lottie-player
                                    src="https://assets2.lottiefiles.com/packages/lf20_ya4ycrti.json"
                                    background="transparent"
                                    speed="1"
                                    loop
                                    autoplay
                                ></lottie-player>
                            )}

                            {result.verdict === "Fail" && (
                                <lottie-player
                                    src="https://assets4.lottiefiles.com/packages/lf20_qp1spzqv.json"
                                    background="transparent"
                                    speed="1"
                                    loop
                                    autoplay
                                ></lottie-player>
                            )}
                        </div>
                    </div>
                )}

                {view === "review" && (
                    <div className="flex flex-col gap-2">
                        {questions.map((question, index) => {
                            const isCorrect =
                                question.correctOption === selectedOptions[index];
                            return (
                                <div
                                    className={`
                  flex flex-col gap-1 p-2 ${isCorrect ? "bg-success" : "bg-error"
                                        }
                `}
                                >
                                    <h1 className="text-xl">
                                        {index + 1} : {question.name}
                                    </h1>
                                    <h1 className="text-md">
                                        Submitted Answer : {selectedOptions[index]} -{" "}
                                        {question.options[selectedOptions[index]]}
                                    </h1>
                                    <h1 className="text-md">
                                        Correct Answer : {question.correctOption} -{" "}
                                        {question.options[question.correctOption]}
                                    </h1>
                                </div>
                            );
                        })}

                        <div className="flex justify-center gap-2">
                            <button
                                className="primary-outlined-btn"
                                onClick={() => {
                                    navigate("/");
                                }}
                            >
                                Close
                            </button>

                        </div>
                    </div>
                )}
                
                <ProctoringWarning
                    visible={showWarning}
                    violations={violations}
                    onDismiss={dismissWarning}
                    isAutoSubmitting={violations >= 2}
                />
            </div>
        )
    );
}

export default WriteExam;
