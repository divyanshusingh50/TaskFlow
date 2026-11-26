import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const mongoUrl= process.env.MONGO_URI;

mongoose.connect(mongoUrl)


const db= mongoose.connection

db.on("connected",()=>{
    console.log('DB connected')
})

db.on("error",(err)=>{
    console.log('DB error')
})
db.on("disconnected",()=>{
    console.log('DB disconnected')
})

export default db;