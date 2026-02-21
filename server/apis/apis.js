const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const cors = require("cors");

const userController = require("./controllers/user");
const folderController = require("./controllers/folder");
const fileController = require("./controllers/file");


const app = express();

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Explicit CORS preflight handling to ensure custom headers (e.g. X-Requested-With)
// used by upload libraries are always allowed.
app.use((req, res, next) => {
    const requestOrigin = req.headers.origin || "*";
    const requestHeaders =
        req.headers["access-control-request-headers"] ||
        "Content-Type, Authorization, X-Requested-With, Accept, Origin";

    res.header("Access-Control-Allow-Origin", requestOrigin);
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.header("Access-Control-Allow-Headers", requestHeaders);

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    next();
});

const corsOptions = {
    origin: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Accept",
        "Origin",
    ],
    credentials: true,
    optionsSuccessStatus: 204,
    maxAge: 86400,
};
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

const configureAppRoutes = () => {
    if (app.locals.__routesConfigured) {
        return;
    }
    app.locals.__routesConfigured = true;

    app.use("/api/v1/user/", userController);
    app.use("/api/v1/folder/", folderController);
    app.use("/api/v1/file/", fileController);

    app.get("/api/v1/healthy", (_req, res) => {
        res.send({ status: "healthy", req: _req.headers });
    });

    app.use("/", express.static(path.join(__dirname, "../ui")));
    app.get("*", (_req, res) => {
        console.log("url:", _req.url);
        res.sendFile(path.join(__dirname, "../ui/index.html"));
    });
};

const startAPIServer = (options = {}) => {
    const { serverless = false } = options;
    configureAppRoutes();
    if (!serverless) {
        const PORT = process.env.PORT || 3000;
        app.listen(PORT);
        console.log(`Express server started on port: ${PORT}!`);
    }
    return app;
};
module.exports = { startAPIServer }   
