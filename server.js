import express from "express"
import bodyParser from "body-parser"
import db from "./config/db.js"
import dotenv from "dotenv";
dotenv.config();

const app=express();


app.use(bodyParser.json())


app.get('/',(req,res)=>{
    res.status(200).json({message:"Welcome to Taskflow",status:true});
})

app.get("/health",(req,res)=>{

    res.status(200).json({message:"Taskflow server is running",status:true})

})



app.listen(process.env.PORT)
