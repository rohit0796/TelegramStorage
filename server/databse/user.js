const mongoose = require('mongoose');
const { makeFolderModel } = require('./folder')
const { FolderModel } = require('./folder')
const bcrypt = require('bcrypt');

const Schema = mongoose.Schema;

const UserSchema = new Schema({
    username: {
        type: String,
        required: [true, 'Username is required!'],
        unique: true,
    },
    password: String,
    botToken: { type: String, required: true },
    chatId: { type: String, required: true },
    createdDate: Date,
    rootFolder: {
        type: Schema.Types.ObjectId,
        ref: 'FolderSchema',
    },
});

// Compile model from schema
const UserModel = mongoose.model('UserModel', UserSchema);

const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    return hash;
};

const validatePassword = (password, hash) => {
    return bcrypt.compare(password, hash);
};

const registerUser = async (username, password, botToken, chatId) => {
    try {
        const hash = await hashPassword(password);
        // Creating new user
        const userModel = new UserModel({
            username,
            password: hash,
            botToken,
            chatId,
            createdDate: new Date(),
        });
        const userData = await userModel.save();
        // Creating root folder model
        const rootFolder = await makeFolderModel(userData._id, '', 'root', null);

        // Update the user with the root folder reference
        await UserModel.updateOne(
            { _id: userData._id },
            { rootFolder }
        );

        const response = userData.toJSON();
        delete response.password;
        console.log(`User "${username}" registered!`);
        return response;
    } catch (e) {
        console.log('Error while registering user');
        throw e;
    }
};

const loginUser = async (username, password) => {
    try {
        const record = await UserModel.findOne({ username });
        if (record) {
            const isValid = await validatePassword(password, record.password);
            if (isValid) {
                console.log('Login success!', record._id);
                return {
                    id: record._id,
                    token: record.botToken,
                    chatId: record.chatId,
                };
            } else {
                console.log('Wrong password!');
                throw new Error('Login Error!');
            }
        } else {
            console.log('No such user!');
            throw new Error('No such user!');
        }
    } catch (e) {
        console.log('Error while login!');
        throw e;
    }
};

const deRegisterUser = async (username, password) => {
    try {
        const record = await UserModel.findOne({ username });
        if (record) {
            const isValid = await validatePassword(password, record.password);
            if (isValid) {
                console.log('Login success!');
                try {
                    const owner = record._id;
                    await record.delete();
                    console.log(`User "${username}" deleted!`);
                    console.log(`Deleting all the folders of ${username}`);
                    const deleteResult = await FolderModel.deleteMany({
                        owner,
                    });
                    console.log(`Deleted all the folders of ${username}`, deleteResult);
                    return true;
                } catch (e) {
                    console.log('Error', e);
                    throw e;
                }
            } else {
                console.log('Login Error!');
                throw new Error('Login Error!');
            }
        } else {
            console.log('No such user!');
            throw new Error('No such user!');
        }
        return false;
    } catch (e) {
        console.log('Error while login!', e);
        throw e;
    }
};

const getUserById = async (id) => {
    const user = await UserModel.findOne({ _id: id });
    if (!user) {
        throw new Error("No such user!");
    }
    return {
        id: user._id,
        username: user.username,
        botToken: user.botToken,
        chatId: user.chatId,
    };
};

const updateBotSettings = async (id, botToken, chatId) => {
    if (!id || !botToken || !chatId) {
        throw new Error("id, botToken and chatId are required!");
    }
    const updated = await UserModel.findOneAndUpdate(
        { _id: id },
        {
            botToken,
            chatId,
        },
        { new: true }
    );
    if (!updated) {
        throw new Error("No such user!");
    }
    return {
        id: updated._id,
        username: updated.username,
        botToken: updated.botToken,
        chatId: updated.chatId,
    };
};

// Export the functions
module.exports = {
    registerUser,
    loginUser,
    deRegisterUser,
    getUserById,
    updateBotSettings,
    hashPassword,
    validatePassword,
    UserModel
};
