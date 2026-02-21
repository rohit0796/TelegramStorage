const express = require('express');
const multer = require('multer');
const {
    downloadDocument,
    getDownloadURL,
    removeDocument,
    uploadDocument,
} = require('../../bot');
const { injectOwnerId } = require('../middlewares');
const { addFile, removeFile } = require('../../databse/folder');
const mongoose = require('mongoose');
const {
    MAX_MEDIA_SIZE_BYTES,
    TELEGRAM_BOT_CLOUD_MAX_UPLOAD_BYTES,
} = require('../../constants');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_MEDIA_SIZE_BYTES,
    },
    fileFilter: (_req, file, cb) => {
        if (file?.mimetype?.startsWith('image/') || file?.mimetype?.startsWith('video/')) {
            cb(null, true);
            return;
        }
        cb(new Error('Only photos and videos are allowed.'));
    },
});

const file = express.Router();

file.use(injectOwnerId);

file.post('/upload', (req, res) => {
    upload.single('file')(req, res, async (uploadError) => {
        try {
            if (uploadError) {
                if (uploadError instanceof multer.MulterError && uploadError.code === 'LIMIT_FILE_SIZE') {
                    res.status(400).send({
                        message:
                            'Media larger than 100MB is not allowed here. Please upload a smaller file.',
                    });
                    return;
                }
                res.status(400).send({
                    message: uploadError.message || 'Upload failed.',
                });
                return;
            }

            if (!req.file) {
                res.status(400).send({ message: 'No media file received.' });
                return;
            }

            if (req.file.size > TELEGRAM_BOT_CLOUD_MAX_UPLOAD_BYTES) {
                res.status(400).send({
                    message:
                        'Telegram cloud bot uploads support up to 50MB. Please upload bigger files directly in Telegram app.',
                });
                return;
            }

            const chatId = req.headers.chatId;
            const token = req.headers.token;
            const owner = req.headers.owner;
            const parsedMediaDate = Number(req.body.mediaDate);
            const mediaDate =
                Number.isFinite(parsedMediaDate) && parsedMediaDate > 0
                    ? parsedMediaDate
                    : undefined;

            const response = await uploadDocument(
                req.file.buffer,
                req.file.originalname,
                req.file.mimetype,
                token,
                chatId
            );

            const updatedFolder = await addFile(
                new mongoose.Types.ObjectId(owner),
                req.body.path,
                req.file.originalname,
                {
                    ...(response.document || response.video || response.photo || response.sticker),
                    media_date: mediaDate,
                    message_id: response.message_id,
                    message_date: response.date,
                }
            );
            res.send(updatedFolder);
        } catch (e) {
            const statusCode = e?.statusCode || 500;
            res.status(statusCode).send({
                e,
                message: e?.message,
            });
        }
    });
});

file.get('/download', async (req, res) => {
    try {
        const token = req.headers.token;
        const filePath = await downloadDocument(req.query.fileId, token);
        const url = getDownloadURL(filePath, token);
        res.send({ url });
    } catch (e) {
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

file.post('/remove', async (req, res) => {
    try {
        const token = req.headers.token;
        const owner = req.headers.owner;
        const chatId = req.headers.chatId;

        const filePath = req.body.path;
        const fileId = req.body.fileId; // MongoDB ID
        const messageId = req.body.messageId; // Telegram ID

        // Remove from MongoDB
        await removeFile(new mongoose.Types.ObjectId(owner), filePath, fileId);
        // Remove from Telegram
        const tgResponse = await removeDocument(messageId, token, chatId);
        res.send({ folder: tgResponse });
    } catch (e) {
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

module.exports = file;
