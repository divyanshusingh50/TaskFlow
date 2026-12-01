import express from "express"
import bodyParser from "body-parser"
import db from "./config/db.js"
import dotenv from "dotenv";
import UserRouter from './routes/usersRoutes.js'
import AuthRouter from "./routes/authRoutes.js"
import ProjectRouter from "./routes/projectsRoutes.js";
import TaskRouter from "./routes/taskRoutes.js"
import CommentRouter from "./routes/commentRoutes.js"
import ActivityRouter from "./routes/activityRoutes.js"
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
app.use('/api/projects',ProjectRouter)
app.use('/api/tasks',TaskRouter)
app.use('/api/comments',CommentRouter)
app.use('/api/activity',ActivityRouter)


app.listen(process.env.PORT)
