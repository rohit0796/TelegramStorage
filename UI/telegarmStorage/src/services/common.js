import axios from "axios";
import { createBrowserHistory } from "history";

console.log("Env:", process.env.NODE_ENV);

let cachedBaseURL = "";

const normalizeURL = (url) => (url || "").replace(/\/+$/, "");
const ENV_API_BASE_URL = normalizeURL(import.meta.env.VITE_API_BASE_URL || "");

const getDeployments = () => {
  const deployments = [];
  if (ENV_API_BASE_URL) {
    deployments.push(ENV_API_BASE_URL);
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    const { origin, protocol, hostname } = window.location;
    deployments.push(`${protocol}//${hostname}:3000`);
    deployments.push(normalizeURL(origin));
  }
  deployments.push("http://localhost:3000");
  return [...new Set(deployments.map(normalizeURL))];
};

const getBaseURLPromise = async () => {
  if (cachedBaseURL) {
    return cachedBaseURL;
  }
  const deployments = getDeployments();

  return new Promise(async (resolve, reject) => {
    for (const URL of deployments) {
      try {
        const response = await fetch(`${URL}/api/v1/healthy`);
        if (!response.ok) {
          continue;
        }
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          continue;
        }
        const healthData = await response.json();
        if (healthData?.status !== "healthy") {
          continue;
        }
        cachedBaseURL = URL;
        console.log("Server Found: ", URL);
        resolve(URL);
        break;
      } catch (e) {
        console.log(`${URL} not available!`, e);
      }
    }

    reject("No deployments found!");
  });
};

export const getBaseURL = () => cachedBaseURL;
export const ensureBaseURL = async () => {
  await getBaseURLPromise();
  return cachedBaseURL;
};

export const makeRequest = async (url, reqMethod, reqData, onUploadProgress, onDownloadProgress) => {
  try {
    await getBaseURLPromise();
    const response = await axios({
      headers: {
        Authorization: `bearer ${localStorage.getItem("accessToken")}`,
      },
      baseURL: cachedBaseURL,
      url,
      method: reqMethod,
      data: reqData?.body,
      params: reqData?.queryParams,
      onUploadProgress,
      onDownloadProgress,
    });
    return response;
  } catch (e) {
    if (e.response && e.response.status === 401) {
      history.push("/login");
    }
    throw e;
  }
};

export const showErrorMessage = (title, description) => {
  console.error(`Error: ${title}`, description);
  if (typeof window !== "undefined") {
    window.alert(description || title || "Something went wrong.");
  }
};

export const history = createBrowserHistory();

export const isLoggedIn = () => {
  return !!localStorage.getItem("accessToken");
};

export const shortenFileName = (fileName, type = "file", length = 15) => {
  const file = fileName.substring(0, length);
  if (type === "folder") {
    return `${file}${fileName.length > length ? "..." : ""}`;
  }
  try {
    const fileParts = fileName.split(".");
    const [extension] = fileParts.slice(-1);
    const fileNameWithoutExt = fileParts.slice(0, -1).join(".");
    return `${fileNameWithoutExt.substring(0, length)}.${extension}`;
  } catch (e) {
    return file;
  }
};

export const getFileSize = (size) => {
  size = Number(size);
  let unit = "KB";
  size = Math.ceil(size / 1000);
  if (size > 1000) {
    unit = "MB";
    size /= 1000;
    return `${size.toFixed(1)} ${unit}`;
  }
  return `${size} ${unit}`;
};

export const showSuccessMessage = (description) => {
  console.log(`Success: ${description}`);
};
