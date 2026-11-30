import mongoose from "mongoose";
import { type } from "node:os";
import { title } from "node:process";

const taskSchema= new mongoose.Schema({


    title:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true,
    },
    project:{
        type:String, //project refrence id,
        required:true

    },
    createdBy:{
        tyoe:String, // redrence to user
        required:true
    },
    assignedTo:{
        type:String, //refrence to assigned user

    },
    status:{
        type:String,
        enum:["todo","inProgress","Completed"]
    },
    priority:{
        type:String,
        enum:["low","medium","high"]
    },
    dueDate:{
        type:Date //Task deadline
    },
    completedAt:{
        type:Date //complition time
    },
    tags:{
        type:[String], // task labels
        default:[]
    },
    isArchived:{
        type:Boolean,
        default:false
    },
    createdAt:{
            type: Date,
            default:Date.now,
    },
    updatedAt:{
            type:Date,
            default:Date.now
    }



})

const Task= mongoose.model("Task",taskSchema);
export default Task;