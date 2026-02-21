const delay = async (ms) => {
    return new Promise((res) => {
        setTimeout(() => {
            res("");
        }, ms);
    });
};

const getSecret = (secretName) => {
    const secret = process.env[secretName];
    if (!secret) {
        console.log(`Secret ${secretName} is not defined in env`);
        throw new Error("Server error while reading secret!");
    }
    return secret;
};

module.exports = { delay, getSecret }  