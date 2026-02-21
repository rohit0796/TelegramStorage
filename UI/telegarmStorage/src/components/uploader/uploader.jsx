import "./styles.css";
import Dropzone from "react-dropzone-uploader";
import { isMobile } from "react-device-detect";
import { UPLOAD_FILE } from "../../services/endpoints";
import { ensureBaseURL, getBaseURL, showErrorMessage } from "../../services/common";
import React, { useEffect, useState } from "react";

const MAX_MEDIA_SIZE_BYTES = 100 * 1024 * 1024;
const OVERSIZE_MESSAGE =
    "Media larger than 100MB is not allowed here. you can directly upload it in telegram.";


const Uploader = ({ path, done }) => {
    const [baseReady, setBaseReady] = useState(!!getBaseURL());
    const [preparingUpload, setPreparingUpload] = useState(!getBaseURL());

    useEffect(() => {
        let mounted = true;
        ensureBaseURL()
            .then(() => {
                if (mounted) {
                    setBaseReady(true);
                    setPreparingUpload(false);
                }
            })
            .catch((error) => {
                if (mounted) {
                    setPreparingUpload(false);
                    showErrorMessage("Upload Error", error?.message || "Unable to connect to upload server.");
                }
            });
        return () => {
            mounted = false;
        };
    }, []);

    const notifyError = (message) => {
        showErrorMessage("Upload Error", message);
    };

    const getUploadParams = async ({ file }) => {
        try {
            setPreparingUpload(true);
            let baseURL = getBaseURL();
            if (!baseURL) {
                baseURL = await ensureBaseURL();
            }
            const body = new FormData();
            body.append("file", file);
            body.append("path", path);
            if (file?.lastModified) {
                body.append("mediaDate", String(file.lastModified));
            }
            return {
                url: `${baseURL}${UPLOAD_FILE}`,
                body,
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                },
            };
        } catch (error) {
            notifyError(error?.message || "Unable to start upload.");
            throw error;
        } finally {
            setPreparingUpload(false);
        }
    };

    const handleChangeStatus = ({ meta, xhr }, status) => {
        if (status === "preparing" || status === "getting_upload_params" || status === "started" || status === "uploading") {
            setPreparingUpload(true);
        }

        if (status === "done") {
            setPreparingUpload(false);
            done(JSON.parse(xhr.response));
            return;
        }

        if (status === "error_upload") {
            setPreparingUpload(false);
            let message = "Upload failed.";
            try {
                const parsed = JSON.parse(xhr?.response || "{}");
                if (parsed?.message) {
                    message = parsed.message;
                }
            } catch (e) {
                if (xhr?.responseText) {
                    message = xhr.responseText;
                }
            }
            notifyError(message);
            return;
        }

        if (status === "error_validation" || status === "rejected_file_type" || status === "error_file_size") {
            setPreparingUpload(false);
            notifyError(meta?.validationError || OVERSIZE_MESSAGE);
        }
    };

    const validateMedia = ({ file }) => {
        const mimeType = file?.type || "";
        if (!mimeType.startsWith("image/") && !mimeType.startsWith("video/")) {
            return "Only photos and videos are allowed.";
        }
        if ((file?.size || 0) > MAX_MEDIA_SIZE_BYTES) {
            return OVERSIZE_MESSAGE;
        }
        return null;
    };

    return (
        <Dropzone
            getUploadParams={getUploadParams}
            onChangeStatus={handleChangeStatus}
            validate={validateMedia}
            accept="image/*,video/*"
            maxSizeBytes={MAX_MEDIA_SIZE_BYTES}
            disabled={!baseReady}
            inputContent={
                preparingUpload
                    ? "Preparing upload..."
                    : isMobile
                        ? "Upload photo/video (max 100MB)"
                        : "Drag & Drop photos/videos (max 100MB each)"
            }
        />
    );
};
export default Uploader;
