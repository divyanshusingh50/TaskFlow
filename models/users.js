import mongoose from "mongoose";
import { type } from "node:os";
import bcrypt from "bcrypt"

const usersSchema= new mongoose.Schema({
    name:{
        type:String,
        required:true
    
    },
    email:{
        type:String,
        required:true,
        unique:true
    },
    password:{
        type:String,
        required:true

    },
    profileImage:{
        type:String,
        default:""

    },
    role:{
        type:String,
        required:true,
        enum:["user","admin"],
        default:"user"
    },
    isActive:{
        type:Boolean,
        default:true,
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

usersSchema.pre("save", async function(){
    const person= this;

  if (!person.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  person.password = await bcrypt.hash(person.password, salt);


})

usersSchema.methods.comparePasswords=async function(candidatePassowrd){
    try{
        const isMatch= await bcrypt.compare(candidatePassowrd,this.password);
        return isMatch;
    }
    catch(e){
        throw e;
    }
}



const Users= mongoose.model("Users",usersSchema);

export default Users;