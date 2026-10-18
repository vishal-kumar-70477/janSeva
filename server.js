const app = require("./src/app")
const connectDb = require("./src/config/db")


async function startServer(){
    try{
        await connectDb();
        app.listen(3000,()=>{
            console.log("Server is running at port 3000");
        });
    }catch(error){
        console.error("Could not connect to the database; the server was not started.",error);
        process.exitCode = 1;
    }
}

startServer();