// Replacing import statements with require
const mongoose = require("mongoose");

// Replacing export statements with module.exports
const { registerUser, loginUser } = require("./user");
const { listFolder } = require("./folder");

// Exporting the functions using module.exports
module.exports = {
    registerUser,
    loginUser,
    listFolder
};


const MONGO_URL = `mongodb+srv://${process.env.mongoUser}:${process.env.mongoPassword}@cluster0.iz0xyeb.mongodb.net/telegram?retryWrites=true&w=majority`;

const connect = () => {
    console.log("Connecting to DB...");
    mongoose
        .connect(MONGO_URL)
        .then(() => console.log("Connected to DB"))
        .catch((e) => console.log(e));
};

module.exports = { MONGO_URL, connect }