const { default: axiosInstance } = require(".");

export const getMyNotifications = async () => {
  try {
    const response = await axiosInstance.post("/api/notifications/get-my-notifications");
    return response.data;
  } catch (error) {
    return error.response.data;
  }
};

export const markNotificationAsRead = async (payload) => {
  try {
    const response = await axiosInstance.post("/api/notifications/mark-as-read", payload);
    return response.data;
  } catch (error) {
    return error.response.data;
  }
};

export const markAllNotificationsAsRead = async () => {
  try {
    const response = await axiosInstance.post("/api/notifications/mark-all-as-read");
    return response.data;
  } catch (error) {
    return error.response.data;
  }
};

