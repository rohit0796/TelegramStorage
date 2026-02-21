const { NextFunction, Request, Response } = require("express");
const jwt = require("jsonwebtoken");

const { getSecret } = require("../utils");


const injectOwnerId = (
    req,
    res,
    next
) => {
    try {
        const auth = req.headers.authorization; // Bearer <token>
        const token = auth?.split(" ")[1];
        if (!token) {
            console.log("JWT token not found!");
            throw "";
        }
        const jwtSecret = getSecret("jwtSecret");
        const isValid = jwt.verify(token, jwtSecret);
        if (isValid) {
            const tokenInfo = jwt.decode(token);
            req.headers["owner"] = tokenInfo["id"];
            req.headers["chatId"] = tokenInfo["chatId"];
            req.headers["token"] = tokenInfo["token"];
            next();
        } else {
            console.log("Invalid Token!");
            throw "";
        }
    } catch (e) {
        console.log(e);
        res.status(401).send("Unauthorized!");
    }
};
module.exports = { injectOwnerId }