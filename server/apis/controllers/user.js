const express = require("express");
const jwt = require("jsonwebtoken");
const { JWT_EXPIRY } = require("../../constants");
const { injectOwnerId } = require("../middlewares");

const {
    deRegisterUser,
    getUserById,
    loginUser,
    registerUser,
    updateBotSettings,
} = require("../../databse/user");

const user = express.Router();

/**
 * POST: { body.username, body.password }
 */

user.post("/login", async (req, res) => {
    try {
        const secret = process.env.jwtSecret;
        if (!secret) {
            console.log("JWT Secret not defined in the env!");
            throw new Error("Internal server error");
        }
        const { id, chatId, token } = await loginUser(
            req.body.username,
            req.body.password
        );
        const JWTtoken = await jwt.sign({ id, chatId, token }, secret, {
            expiresIn: JWT_EXPIRY,
        });
        res.send({ token: JWTtoken });
    } catch (e) {
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

const makeJWTToken = async (id, chatId, token) => {
    const secret = process.env.jwtSecret;
    if (!secret) {
        console.log("JWT Secret not defined in the env!");
        throw new Error("Internal server error");
    }
    return jwt.sign({ id, chatId, token }, secret, {
        expiresIn: JWT_EXPIRY,
    });
};

/**
 * POST: { body.username, body.password, body.botToken, body.chatId }
 */
user.post("/register", async (req, res) => {
    try {
        const user = await registerUser(
            req.body.username,
            req.body.password,
            req.body.botToken,
            req.body.chatId
        );
        res.send(user);
    } catch (e) {
        console.log(e);
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

/**
 * GET: read current telegram bot settings for logged in user
 */
user.get("/settings", injectOwnerId, async (req, res) => {
    try {
        const owner = req.headers.owner;
        const userDetails = await getUserById(owner);
        res.send({
            username: userDetails.username,
            botToken: userDetails.botToken,
            chatId: userDetails.chatId,
        });
    } catch (e) {
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

/**
 * POST: update bot settings for logged in user
 * body: { botToken, chatId }
 */
user.post("/settings", injectOwnerId, async (req, res) => {
    try {
        const owner = req.headers.owner;
        const userDetails = await updateBotSettings(
            owner,
            req.body.botToken,
            req.body.chatId
        );
        const token = await makeJWTToken(
            userDetails.id,
            userDetails.chatId,
            userDetails.botToken
        );
        res.send({
            username: userDetails.username,
            chatId: userDetails.chatId,
            token,
        });
    } catch (e) {
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

/**
 * POST: { body.username, body.password }
 */
user.post("/deregister", async (req, res) => {
    try {
        const done = await deRegisterUser(req.body.username, req.body.password);
        res.send({ done });
    } catch (e) {
        console.log(e);
        res.status(500).send({
            e,
            message: e?.message,
        });
    }
});

module.exports = user ;
