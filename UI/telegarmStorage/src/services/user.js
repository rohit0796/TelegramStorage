import { history, makeRequest, showErrorMessage, showSuccessMessage } from "./common";
import { IS_LOGGED_IN, LOGIN, REGISTER, USER_SETTINGS } from "./endpoints";

export const handleLogin = async (values) => {
    try {
        const loginRequest = await makeRequest(LOGIN, "POST", {
            body: {
                username: values.username,
                password: values.password,
            },
        });
        const { data } = loginRequest || {};
        if (!data?.token) {
            throw new Error("Login failed. Check server URL and credentials.");
        }
        localStorage.setItem("accessToken", data.token);
        history.push("/home?path=%2Froot");
    } catch (e) {
        showErrorMessage(
            "Authentication Error",
            e || "Unable to login. Check network/server and credentials."
        );
    }
};

export const isLoggedIn = async () => {
    try {
        const loginStatus = await makeRequest(IS_LOGGED_IN, "GET");
        return loginStatus;
    } catch (e) {
        console.log("Unauthorized user!");
        return false;
    }
};

export const handleRegistration = async (values) => {
    try {
        const registrationResponse = await makeRequest(REGISTER, "POST", {
            body: {
                username: values.username,
                password: values.password,
                botToken: values.botToken,
                chatId: values.chatId
            },
        });
        const { data } = registrationResponse;
        showSuccessMessage("User : " + data.username + " registered successfully.. Continue Login");
        history.push("/login");
    } catch (e) {
        showErrorMessage("Authentication Error", "Couldn't register" + values.username);
    }
};

export const getBotSettings = async () => {
    const request = await makeRequest(USER_SETTINGS, "GET");
    return request?.data || {};
};

export const updateBotSettings = async (botToken, chatId) => {
    const request = await makeRequest(USER_SETTINGS, "POST", {
        body: {
            botToken,
            chatId,
        },
    });
    const data = request?.data;
    if (!data?.token) {
        throw new Error("Failed to update bot settings.");
    }
    localStorage.setItem("accessToken", data.token);
    return data;
};
