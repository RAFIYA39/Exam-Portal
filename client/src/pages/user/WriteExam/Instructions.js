import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { message } from "antd";
import { HideLoading, ShowLoading } from "../../../redux/loaderSlice";
import { useSelector } from "react-redux";

function Instructions({ examData, setView, startTimer, verifyCredentials, dispatch }) {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.users);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isVerified, setIsVerified] = useState(false);

  const formatTime = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleVerifyCredentials = async () => {
    if (!email) {
      message.error("Please enter your email");
      return;
    }
    if (!password) {
      message.error("Please enter your password");
      return;
    }

    try {
      dispatch(ShowLoading());
      const response = await verifyCredentials({ email, password });
      dispatch(HideLoading());
      
      if (response.success) {
        setIsVerified(true);
        message.success("Credentials verified successfully");
      } else {
        message.error(response.message || "Invalid email or password");
      }
    } catch (error) {
      dispatch(HideLoading());
      message.error(error.message || "Failed to verify credentials");
    }
  };

  const handleStartExam = () => {
    if (!isVerified) {
      message.error("Please verify your credentials first");
      return;
    }
    startTimer();
    setView("questions");
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <ul className="flex flex-col gap-1">
        <h1 className="text-2xl underline">Instructions</h1>
        <li>Exam must be completed in {formatTime(examData.duration)} (minutes:seconds).</li>
        <li>
          Exam will be submitted automatically after {formatTime(examData.duration)}.
        </li>
        <li>Once submitted, you cannot change your answers.</li>
        <li>Do not refresh the page.</li>
        <li>
          You can use the <span className="font-bold">"Previous"</span> and{" "}
          <span className="font-bold">"Next"</span> buttons to navigate between
          questions.
        </li>
        <li>
          Total marks of the exam is{" "}
          <span className="font-bold">{examData.totalMarks}</span>.
        </li>
        <li>
          Passing marks of the exam is{" "}
          <span className="font-bold">{examData.passingMarks}</span>.
        </li>
      </ul>

      {!isVerified && (
        <div className="flex flex-col gap-2 w-full max-w-md">
          <h2 className="text-xl font-bold">Authentication Required</h2>
          <p className="text-md">Please enter your email and password to proceed with the exam:</p>
          <div className="flex flex-col gap-2">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  handleVerifyCredentials();
                }
              }}
            />
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  handleVerifyCredentials();
                }
              }}
            />
            <button
              className="primary-contained-btn"
              onClick={handleVerifyCredentials}
            >
              Verify Credentials
            </button>
          </div>
        </div>
      )}

      {isVerified && (
        <div className="flex flex-col gap-2 items-center">
          <div className="text-success text-lg font-bold">
            ✓ Credentials Verified
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button className="primary-outlined-btn"
         onClick={()=>navigate('/')}
        >
              CLOSE
        </button>
        <button
          className="primary-contained-btn"
          onClick={handleStartExam}
          disabled={!isVerified}
          style={{
            opacity: isVerified ? 1 : 0.5,
            cursor: isVerified ? "pointer" : "not-allowed"
          }}
        >
          Start Exam
        </button>
      </div>
    </div>
  );
}

export default Instructions;