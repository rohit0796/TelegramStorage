const { startAPIServer } = require("../apis/apis");

const app = startAPIServer({ serverless: true });

module.exports = app;
