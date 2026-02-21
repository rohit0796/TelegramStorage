const env = require("dotenv");
env.config();

const { connect } = require("./databse/database");
const { startAPIServer } = require("./apis/apis");

// Connecting to MongoDB before all operations.
connect();
// Start Express Server
startAPIServer();
