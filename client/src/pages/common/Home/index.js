import { Col, message, Row } from "antd";
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getAllExams } from "../../../apicalls/exams";
import { HideLoading, ShowLoading } from "../../../redux/loaderSlice";
import PageTitle from "../../../components/PageTitle";
import { useNavigate } from "react-router-dom";
import { getAllReportsByUser } from "../../../apicalls/reports";
import moment from "moment";

function Home() {
  const [exams, setExams] = React.useState([]);
  const [attemptedExamIds, setAttemptedExamIds] = React.useState([]);
  const [currentTime, setCurrentTime] = React.useState(new Date());
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.users);

  const formatTime = (totalSeconds) => {
    if (!totalSeconds) return "00:00";
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getExams = async () => {
    try {
      dispatch(ShowLoading());
      const response = await getAllExams();
      if (response.success) {
        setExams(response.data);
      } else {
        message.error(response.message);
      }
      dispatch(HideLoading());
    } catch (error) {
      dispatch(HideLoading());
      message.error(error.message);
    }
  };
const getUserReports = async () => {
  const response = await getAllReportsByUser();
  if (response.success) {
    const ids = response.data.map((report) => report.exam._id);
    setAttemptedExamIds(ids);
  }
};

  useEffect(() => {
    getExams();
    getUserReports();
  }, []);

  // keep current time updated so button state can change without reload
  useEffect(() => {
    const id = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    user && (
      <div>
        <PageTitle title={`Hi ${user.name}, Welcome to Exam Portal`} />
        <div className="divider"></div>
        {(() => {
          const visibleExams = exams.filter((exam) => {
            if (user?.isAdmin) return true;
            if (!exam?.endTime) return true; // keep visible if not configured
            return currentTime <= new Date(exam.endTime);
          });

          if (!visibleExams.length && !user?.isAdmin) {
            return (
              <div className="card-lg p-3">
                <h1 className="text-xl">No exams scheduled</h1>
              </div>
            );
          }

          return (
            <Row gutter={[16, 16]}>
              {visibleExams.map((exam) => (
                <Col span={6}>
                  <div className="card-lg flex flex-col gap-1 p-2">
                    <h1 className="text-2xl">{exam?.name}</h1>

                    <h1 className="text-md">Total Marks : {exam.totalMarks}</h1>
                    <h1 className="text-md">Passing Marks : {exam.passingMarks}</h1>
                    <h1 className="text-md">Duration : {formatTime(exam.duration)}</h1>
                    {exam.startTime && (
                      <h1 className="text-md">
                        Start Time :{" "}
                        {moment(exam.startTime).format("DD-MM-YYYY HH:mm")}
                      </h1>
                    )}
                    {exam.endTime && (
                      <h1 className="text-md">
                        End Time :{" "}
                        {moment(exam.endTime).format("DD-MM-YYYY HH:mm")}
                      </h1>
                    )}

                    {(() => {
                      const now = currentTime;
                      const starts = exam.startTime ? new Date(exam.startTime) : null;
                      const ends = exam.endTime ? new Date(exam.endTime) : null;
                      const beforeStart = starts && now < starts;
                      const afterEnd = ends && now > ends;
                      const disabled = beforeStart || afterEnd;

                      const handleClick = () => {
                        if (disabled) {
                          return;
                        }
                        navigate(`/user/write-exam/${exam._id}`);
                      };

                      return (
                        !attemptedExamIds.includes(exam._id) &&
                        !user.isAdmin && (
                          <button
                            className="primary-outlined-btn"
                            onClick={handleClick}
                            disabled={disabled}
                            style={{
                              opacity: disabled ? 0.5 : 1,
                              cursor: disabled ? "not-allowed" : "pointer",
                            }}
                          >
                            Start Exam
                          </button>
                        )
                      );
                    })()}
                  </div>
                </Col>
              ))}
            </Row>
          );
        })()}
      </div>
    )
  );
}

export default Home;