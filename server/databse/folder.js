const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const FileSchema = new Schema({
    fileName: String,
    content: Object,
});

const FolderSchema = new Schema(
    {
        folderName: {
            type: String,
            required: [true, "foldername is required!"],
        },
        path: String, // eg: /user/folderA/folderB
        folders: [Schema.Types.Mixed],
        files: [FileSchema],
        lastModified: Date,
        created: Date,
        owner: Schema.Types.ObjectId,
        parentFolder: Schema.Types.ObjectId,
    },
    {
        strict: false,
    }
);

const removeTrailingSlash = (path) => {
    return path.slice(-1)[0] === "/" ? path.slice(0, -1) : path; // remove trailing '/'
};

const FolderModel = mongoose.model(`FolderModel`, FolderSchema);

const makeFolderModel = async (owner, path, folderName, parentFolder) => {
    path = removeTrailingSlash(path);
    const folder = new FolderModel({
        folderName,
        path: `${path}/${folderName}`,
        lastModified: new Date(),
        created: new Date(),
        folders: [],
        files: [],
        owner,
        parentFolder,
    });

    await folder.save();
    return folder;
};

const listFolder = async (owner, path) => {
    if (!owner || !path) throw new Error("Owner and path are required!");
    path = removeTrailingSlash(path);
    const folder = await FolderModel.findOne({ path, owner }).populate("folders");
    if (!folder) throw new Error("Folder not found!");
    return folder.toJSON();
};

const makeFolder = async (owner, path, folderName) => {
    if (!owner || !path || !folderName)
        throw new Error("Owner, path and folderName are required!");
    path = removeTrailingSlash(path);
    const folder = await FolderModel.findOne({ path, owner });
    if (!folder) throw new Error("Folder not found!");
    if (folder.folders.find((folder) => folder.folderName === folderName)) {
        throw new Error(`Folder '${folderName}' already exists on path '${path}'`);
    }
    const subFolder = await makeFolderModel(owner, path, folderName, folder._id);
    folder.folders.push(subFolder);
    folder.lastModified = new Date();
    await folder.save();
    return folder.toJSON();
};

const getAllDocsToBeDeleted = async (parentId, accumulator) => {
    const parent = await FolderModel.findOne({ _id: parentId }).populate("folders");
    if (!parent) return;
    const children = parent.folders;
    accumulator.push(...children.map((child) => child._id));
    for (let child of children) {
        await getAllDocsToBeDeleted(child._id, accumulator);
    }
    return accumulator;
};

const removeFolder = async (owner, path) => {
    if (!owner || !path) throw new Error("Owner and path are required!");
    path = removeTrailingSlash(path);
    if (path === "/root") throw new Error("Root folder cannot be deleted!");
    const folder = await FolderModel.findOne({ path, owner }).populate("folders");
    if (!folder) throw new Error("Folder not found!");

    if (folder.parentFolder) {
        const parent = await FolderModel.findOne({ _id: folder.parentFolder }).populate("folders");
        const childIndex = parent.folders.findIndex((child) => child._id.toString() === folder._id.toString());
        parent.folders.splice(childIndex, 1);
        await parent.save();
    }
    const listOfDocs = [folder._id];
    const ids = await getAllDocsToBeDeleted(folder._id, listOfDocs);
    return await FolderModel.deleteMany({ _id: { $in: ids } });
};

const addFile = async (owner, path, fileName, fileContent) => {
    if (!owner || !path || !fileName || !fileContent)
        throw new Error("Owner, path and fileName are required!");

    path = removeTrailingSlash(path);
    const folder = await FolderModel.findOne({ path, owner });
    if (!folder) throw new Error("Folder not found!");

    const file = { fileName, content: fileContent }; // No need for separate FileModel
    folder.files.push(file);

    await folder.save();
    return folder;
};

const removeFile = async (owner, path, fileId) => {
    if (!owner || !path || !fileId)
        throw new Error("Owner, path and fileId are required!");

    path = removeTrailingSlash(path);
    const folder = await FolderModel.findOne({ path, owner });
    if (!folder) throw new Error("Folder not found!");
    const deleteFileIndex = folder.files.findIndex((file) => file._id.toString() === fileId.toString());
    folder.files.splice(deleteFileIndex, 1);
    await folder.save();
    return folder;
};

const addMissingFiles = async (owner, path, files) => {
    if (!owner || !path || !Array.isArray(files)) {
        throw new Error("Owner, path and files are required!");
    }

    path = removeTrailingSlash(path);
    const folder = await FolderModel.findOne({ path, owner });
    if (!folder) throw new Error("Folder not found!");

    const existingMessageIds = new Set(
        folder.files
            .map((file) => file?.content?.message_id)
            .filter((messageId) => messageId !== undefined && messageId !== null)
            .map((messageId) => String(messageId))
    );

    let hasChanges = false;
    for (const file of files) {
        const messageId = String(file?.content?.message_id || "");
        if (!messageId) {
            continue;
        }
        if (existingMessageIds.has(messageId)) {
            const existingFile = folder.files.find(
                (existing) => String(existing?.content?.message_id || "") === messageId
            );
            if (
                existingFile &&
                !existingFile?.content?.message_date &&
                file?.content?.message_date
            ) {
                existingFile.content = {
                    ...existingFile.content,
                    message_date: file.content.message_date,
                };
                hasChanges = true;
            }
            continue;
        }
        folder.files.push(file);
        existingMessageIds.add(messageId);
        hasChanges = true;
    }

    if (hasChanges) {
        folder.lastModified = new Date();
        await folder.save();
    }
    return folder;
};

module.exports = {
    FolderModel,
    makeFolderModel,
    listFolder,
    makeFolder,
    removeFolder,
    addFile,
    removeFile,
    addMissingFiles,
};
