import mongoose from "mongoose";

const projectsSchema = new mongoose.Schema({

    name:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    owner:{
        type:String,// refrence to owner id
        required:true

    },
    members:{
        type:[String],  //Project member refrence,
        default:[]

    },
    color:{
        type:String,

    },
    status:{
        type:String,
        enum:["active","archived"]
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

const Projects= mongoose.model("Projects",projectsSchema);

export default Projects;