const express = require("express");
const mongoose = require("mongoose");
const {
    addMissingFiles,
    listFolder,
    makeFolder,
    removeFolder,
} = require("../../databse/folder");
const { getChatDocuments } = require("../../bot");
const { injectOwnerId } = require("../middlewares");

const folder = express.Router();
const isSyncDebugEnabled = () => process.env.TELEGRAM_SYNC_DEBUG === "1";

folder.use(injectOwnerId);

folder.post("/ls", async (req, res) => {
    try {
        const ownerId = new mongoose.Types.ObjectId(req.headers.owner);
        const token = req.headers.token;
        const chatId = req.headers.chatId;
        const path = req.body.path;
        const ROOT_PATH = "/root";

        if (token && chatId) {
            if (isSyncDebugEnabled()) {
                console.log(
                    `[telegram-sync] ls path=${path}, owner=${ownerId.toString()}, rootPath=${ROOT_PATH}`
                );
            }
            const telegramFiles = await getChatDocuments(token, chatId);
            if (telegramFiles.length) {
                const rootFolder = await addMissingFiles(ownerId, ROOT_PATH, telegramFiles);
                if (isSyncDebugEnabled()) {
                    console.log(
                        `[telegram-sync] root file count after sync=${rootFolder.files?.length || 0}`
                    );
                }
            } else if (isSyncDebugEnabled()) {
                console.log("[telegram-sync] no new telegram files received in this sync");
            }
        }

        const folder = await listFolder(
            ownerId,
            path
        );
        res.send(folder);
    } catch (e) {
        console.log(e);
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

folder.post("/mkdir", async (req, res) => {
    try {
        const folder = await makeFolder(
            new mongoose.Types.ObjectId(req.headers.owner),
            req.body.path,
            req.body.folderName
        );
        res.send(folder);
    } catch (e) {
        console.log(e);
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

folder.post("/rmdir", async (req, res) => {
    try {
        const status = await removeFolder(
            new mongoose.Types.ObjectId(req.headers.owner),
            req.body.path
        );
        res.send(status);
    } catch (e) {
        console.log(e);
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

module.exports = folder;
