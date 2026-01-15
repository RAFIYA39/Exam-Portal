import { message, Modal } from "antd";
import React, { useEffect, useRef, useState } from "react";
import { getUserInfo } from "../apicalls/users";
import { useDispatch, useSelector } from "react-redux";
import { SetUser } from "../redux/usersSlice.js";
import { useNavigate } from "react-router-dom";
import { HideLoading, ShowLoading } from "../redux/loaderSlice";
import {
    getMyNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from "../apicalls/notifications";


function ProtectedRoute({ children }) {
    const { user } = useSelector((state) => state.users);
    const [menu, setMenu] = useState([]);
    const [collapsed, setCollapsed] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [showNotificationsModal, setShowNotificationsModal] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const seenNotificationIdsRef = useRef(new Set());

    const userMenu = [
        {
            title: "Home",
            paths: ["/", "/user/write-exam"],
            icon: <i className="ri-home-line"></i>,
            onClick: () => navigate("/"),
        },
        {
            title: "Reports",
            paths: ["/user/reports"],
            icon: <i className="ri-bar-chart-line"></i>,
            onClick: () => navigate("/user/reports"),
        },
        
        {
            title: "Logout",
            paths: ["/logout"],
            icon: <i className="ri-logout-box-line"></i>,
            onClick: () => {
                localStorage.removeItem("token");
                navigate("/login");
            },
        },
    ];

    const adminMenu = [
        {
            title: "Home",
            paths: ["/", "/user/write-exam"],
            icon: <i className="ri-home-line"></i>,
            onClick: () => navigate("/"),
        },
        {
            title: "Exams",
            paths: ["/admin/exams", "/admin/exams/add"],
            icon: <i className="ri-file-list-line"></i>,
            onClick: () => navigate("/admin/exams"),
        },
        {
            title: "Reports",
            paths: ["/admin/reports"],
            icon: <i className="ri-bar-chart-line"></i>,
            onClick: () => navigate("/admin/reports"),
        },
        
        {
            title: "Logout",
            paths: ["/logout"],
            icon: <i className="ri-logout-box-line"></i>,
            onClick: () => {
                localStorage.removeItem("token");
                navigate("/login");
            },
        },
    ];


    const getUserData = async () => {
        try {
            dispatch(ShowLoading());
            const response = await getUserInfo();
            dispatch(HideLoading());
            if (response.success) {
                dispatch(SetUser(response.data));
                if (response.data.isAdmin) {
                    setMenu(adminMenu);
                } else {
                    setMenu(userMenu);
                }
            } else {
                message.error(response.message);
            }
        } catch (error) {

            navigate("/login");
            dispatch(HideLoading());
            message.error(error.message);
        }
    };

    const fetchNotifications = async ({ showToasts } = { showToasts: false }) => {
        try {
            const response = await getMyNotifications();
            if (response.success) {
                const data = response.data || [];
                setNotifications(data);

                if (showToasts) {
                    const newOnes = data.filter(
                        (n) => n && n._id && !seenNotificationIdsRef.current.has(n._id)
                    );
                    if (newOnes.length) {
                        newOnes.forEach((n) => seenNotificationIdsRef.current.add(n._id));

                        // Toast only for unread
                        newOnes
                            .filter((n) => !n.isRead)
                            .slice(0, 3)
                            .forEach((n) => message.info(n.title || "Notification"));
                    }
                } else {
                    // Initialize seen ids to prevent toast spam on first load
                    data.forEach((n) => n?._id && seenNotificationIdsRef.current.add(n._id));
                }
            }
        } catch (e) {
            // silent
        }
    };

    useEffect(() => {
        if (localStorage.getItem("token")) {
            getUserData();
            fetchNotifications();
        } else {
            navigate("/login");
        }
    }, []);

    useEffect(() => {
        if (!localStorage.getItem("token")) return;
        const id = setInterval(() => {
            fetchNotifications({ showToasts: true });
        }, 30000);
        return () => clearInterval(id);
    }, []);

    const activeRoute = window.location.pathname;

    const getIsActiveOrNot = (paths) => {
        if (paths.includes(activeRoute)) {
            return true;
        } else {
            if (
                activeRoute.includes("/admin/exams/edit") &&
                paths.includes("/admin/exams")
            ) {
                return true;
            }
            if (
                activeRoute.includes("/user/write-exam") &&
                paths.includes("/user/write-exam")
            ) {
                return true;
            }
        }
        return false;
    };

    return (
        <div className="layout">
            <div className="flex gap-2 w-full h-full h-100">
                <div className="sidebar">
                    <div className="menu">
                        {menu.map((item, index) => {
                            return (
                                <div className={`menu-item ${getIsActiveOrNot(item.paths) && "active-menu-item"
                                    }`}
                                    key={index}
                                    onClick={item.onClick}
                                >
                                    {item.icon}
                                    {!collapsed && <span>{item.title}</span>}
                                </div>
                            );
                        })}
                    </div>
                </div>
                <div className="body">
                    <div className="header flex justify-between">
                        {!collapsed && (
                            <i
                                className="ri-close-line"
                                onClick={() => setCollapsed(true)}
                            ></i>
                        )}
                        {collapsed && (
                            <i
                                className="ri-menu-line"
                                onClick={() => setCollapsed(false)}
                            ></i>
                        )}
                        <h1 className="text-2xl text-white">EXAM PORTAL</h1>
                        <div className="flex gap-3 items-center">
                            <div
                                style={{ position: "relative", cursor: "pointer" }}
                                onClick={() => setShowNotificationsModal(true)}
                                title="Notifications"
                            >
                                <i className="ri-notification-3-line text-white"></i>
                                {notifications.filter((n) => !n.isRead).length > 0 && (
                                    <span
                                        style={{
                                            position: "absolute",
                                            top: -6,
                                            right: -6,
                                            background: "red",
                                            color: "white",
                                            borderRadius: "50%",
                                            fontSize: 10,
                                            padding: "2px 6px",
                                        }}
                                    >
                                        {notifications.filter((n) => !n.isRead).length}
                                    </span>
                                )}
                            </div>
                            <div className="flex gap-1 items-center">
                                <i class="ri-user-line"></i>
                                <h1 className="text-md text-white">{user?.name}</h1>
                            </div>
                            <span>Role : {user?.isAdmin ? "Admin" : "User"}</span>
                        </div>
                    </div>
                    <div className="content">
                        {children}
                    </div>
                </div>
            </div>
            <Modal
                title="Notifications"
                open={showNotificationsModal}
                footer={false}
                onCancel={() => setShowNotificationsModal(false)}
            >
                <div className="flex justify-end gap-2 mb-2">
                    <button
                        className="primary-outlined-btn"
                        type="button"
                        onClick={async () => {
                            const resp = await markAllNotificationsAsRead();
                            if (resp?.success) {
                                fetchNotifications();
                            }
                        }}
                    >
                        Mark all read
                    </button>
                </div>
                <div className="flex flex-col gap-2">
                    {notifications.length === 0 && <div>No notifications</div>}
                    {notifications.map((n) => (
                        <div
                            key={n._id}
                            className="card p-2"
                            style={{ opacity: n.isRead ? 0.7 : 1 }}
                            onClick={async () => {
                                if (!n.isRead) {
                                    await markNotificationAsRead({ notificationId: n._id });
                                    fetchNotifications();
                                }
                            }}
                        >
                            <div className="flex justify-between">
                                <div>
                                    <div className="text-md">{n.title}</div>
                                    <div className="text-sm">{n.message}</div>
                                </div>
                                {!n.isRead && <span className="text-sm">New</span>}
                            </div>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    );
}
export default ProtectedRoute