require("dotenv").config();

console.log("Mongo URI:", process.env.MONGO_URI ? "LOADED" : "NOT LOADED");
const connectDB = require("./src/config/db");

const app = require("./src/app");

connectDB();


app.listen(process.env.PORT, ()=>{
    console.log("server running....");
});