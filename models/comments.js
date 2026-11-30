import mongoose from "mongoose";

const commentsSchema= new mongoose.Schema({

task:{
    type:String, //refrence to task
},
user:{
    type:String // refrence to user
},
message:{
    type:String, //comment contents
},
isEdited:{
    type:Boolean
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

const Comment = mongoose.model("Comments",commentsSchema);

export default Comment;