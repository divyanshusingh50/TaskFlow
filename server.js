import express from "express"
import bodyParser from "body-parser"
import db from "./config/db.js"
import dotenv from "dotenv";
import UserRouter from './routes/usersRoutes.js'
import AuthRouter from "./routes/authRoutes.js"
import ProjectRouter from "./models/projects.js";
import TaskRouter from "./models/tasks.js"
import passport from "./passport.js";

dotenv.config();

const app=express();


app.use(bodyParser.json())

app.use(passport.initialize());
const localAuthMiddleware= passport.authenticate('local',{session:false})


app.get('/',(req,res)=>{
    res.status(200).json({message:"Welcome to Taskflow",status:true});
})

app.get("/health",(req,res)=>{

    res.status(200).json({message:"Taskflow server is running",status:true})

})


app.use('/api/user',UserRouter);
app.use('/api/auth',AuthRouter);
app.use('/api/profile',ProjectRouter)




app.listen(process.env.PORT)
