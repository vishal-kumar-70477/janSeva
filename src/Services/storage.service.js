const config = require("../config/config")
const { ImageKit } = require("@imagekit/nodejs");
 
const imgkit = new ImageKit({
    privateKey:config.IMAGEKIT_PRIVATE_KEY,
    timeout:20000,
    maxRetries:0
});
 
async function uploadFile(file){
    const fileName = String(file.originalname || "upload.bin")
        .replace(/^.*[\\/]/,"")
        .replace(/[\r\n"]/g,"_");
    const result = await imgkit.files.upload({
        file:file.buffer.toString("base64"),
        fileName:fileName || "upload.bin"
    });
    return result;
}
 
async function deleteFile(fileId){
    await imgkit.files.delete(fileId)
}
 
module.exports = { uploadFile, deleteFile };