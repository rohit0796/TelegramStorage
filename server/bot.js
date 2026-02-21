const TelegramBot = require("node-telegram-bot-api");

const cachedBots = {};
const cachedUpdateOffsets = {};
const isSyncDebugEnabled = () => process.env.TELEGRAM_SYNC_DEBUG === "1";
const getMemoizedBot = (token) => {
    if (!cachedBots[token]) {
        cachedBots[token] = new TelegramBot(token);
    }
    return cachedBots[token];
};

const isFileTooBigError = (error) => {
    const message = String(error?.message || "").toLowerCase();
    return message.includes("file is too big");
};

const wrapTelegramUploadError = (error) => {
    if (isFileTooBigError(error)) {
        const uploadError = new Error(
            "Telegram Bot API limit reached. Files above 50MB cannot be uploaded via bot API."
        );
        uploadError.statusCode = 400;
        return uploadError;
    }
    return error;
};

const uploadDocument = async (data, fileName, mimeType, token, chatId) => {
    const bot = getMemoizedBot(token);
    const fileOptions = {
        filename: fileName,
        contentType: mimeType || "application/octet-stream",
    };
    const isVideo = String(mimeType || "").startsWith("video/");

    if (isVideo) {
        try {
            return await bot.sendVideo(
                chatId,
                data,
                {
                    supports_streaming: true,
                },
                fileOptions
            );
        } catch (error) {
            if (isSyncDebugEnabled()) {
                console.log("[telegram-upload] sendVideo failed, fallback to sendDocument:", error?.message || error);
            }
            if (isFileTooBigError(error)) {
                throw wrapTelegramUploadError(error);
            }
        }
    }

    try {
        return await bot.sendDocument(chatId, data, {}, fileOptions);
    } catch (error) {
        throw wrapTelegramUploadError(error);
    }
};

const removeDocument = (messageId, token, chatId) => {
    const bot = getMemoizedBot(token);
    return bot.deleteMessage(chatId, messageId);
};

const downloadDocument = async (fileId, token) => {
    const bot = getMemoizedBot(token);
    const file = await bot.getFile(fileId);
    return file.file_path;
};

const getDownloadURL = (fileName, token) => {
    return `https://api.telegram.org/file/bot${token}/${fileName}`;
};

const getChatDocuments = async (token, chatId) => {
    const bot = getMemoizedBot(token);
    const offset = cachedUpdateOffsets[token] || 0;
    let updates = [];
    try {
        updates = await bot.getUpdates({
            offset,
            timeout: 0,
            allowed_updates: ["message", "edited_message"],
        });
    } catch (error) {
        console.log("[telegram-sync] getUpdates failed:", error?.message || error);
        throw error;
    }

    if (updates.length > 0) {
        cachedUpdateOffsets[token] = updates[updates.length - 1].update_id + 1;
    }

    const normalizedChatId = String(chatId);
    const files = [];
    let skippedByChatId = 0;
    let skippedByNoContent = 0;
    let skippedByUnsupportedType = 0;

    if (isSyncDebugEnabled()) {
        console.log(
            `[telegram-sync] getUpdates: offset=${offset}, updates=${updates.length}, targetChatId=${normalizedChatId}`
        );
    }

    for (const update of updates) {
        const message = update.message || update.edited_message;
        if (!message || String(message.chat?.id) !== normalizedChatId) {
            skippedByChatId += 1;
            continue;
        }
        const photoList = Array.isArray(message.photo) ? message.photo : [];
        const bestPhoto = photoList.length ? photoList[photoList.length - 1] : null;
        const content = message.video || message.document || bestPhoto;
        if (!content) {
            skippedByNoContent += 1;
            continue;
        }
        const mediaType = message.video
            ? "video"
            : message.document
                ? "document"
                : "photo";
        if (mediaType === "document") {
            const mimeType = content.mime_type || "";
            if (!mimeType.startsWith("image/") && !mimeType.startsWith("video/")) {
                skippedByUnsupportedType += 1;
                continue;
            }
        }
        const fallbackExt = mediaType === "video" ? "mp4" : "jpg";
        const generatedFileName = `telegram_${message.message_id}.${fallbackExt}`;

        files.push({
            fileName: message.document?.file_name || message.video?.file_name || generatedFileName,
            content: {
                ...content,
                mime_type:
                    content.mime_type ||
                    (mediaType === "video" ? "video/mp4" : "image/jpeg"),
                media_type: mediaType,
                message_id: message.message_id,
                message_date: message.date,
            },
        });
    }

    if (isSyncDebugEnabled()) {
        console.log(
            `[telegram-sync] matchedFiles=${files.length}, skippedByChatId=${skippedByChatId}, skippedByNoContent=${skippedByNoContent}, skippedByUnsupportedType=${skippedByUnsupportedType}`
        );
        if (files.length) {
            const preview = files.slice(0, 5).map((file) => ({
                fileName: file.fileName,
                message_id: file.content.message_id,
                file_id: file.content.file_id,
            }));
            console.log("[telegram-sync] filesPreview:", preview);
        }
    }
    return files;
};

module.exports = {
    uploadDocument,
    removeDocument,
    downloadDocument,
    getDownloadURL,
    getChatDocuments,
};
