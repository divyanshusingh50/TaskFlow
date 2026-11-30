import mongoose from "mongoose";
import { type } from "node:os";

const notificationSchema= new mongoose.Schema({

    recipient:{
        type: String, //refrence to users
    },
    sender:{
type: String,
    },
    task:{
        type: String,


    },
    project:{
         type: String,
    },
    type:{
         type: String,

    },
    message:{
         type: String,

    },
    isRead:{
        type:Boolean

    },
    createdAt:{
type: Date,
            default:Date.now,
    }

})

const Notification= mongoose.model("Notification",notificationSchema)

export default Notification