import mongoose from "mongoose";
import { deflate } from "node:zlib";

const activityLogSchema= new mongoose.Schema({

    user:{
        type:String,
        required:true
    },
    project:{
        type:String,
        required:true
    },
    task:{
            type:String,
        },
        action:{
                type:String,
                enum:["created","updated","deleted","completed"]
            },

    description:{
            type:String,  // Activity description
            required:true,
        },

    metadata:{
        type:String,
    },

    createdAt:{
                type: Date,
                default:Date.now,
        },
})

const ActivityLog = mongoose.model("ActivityLog",activityLogSchema)

export default ActivityLog;