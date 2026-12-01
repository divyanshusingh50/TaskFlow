import express from "express";
import User from "../models/users.js"
const router= express.Router();

router.post('/',async(req,res)=>{

    try{
        const bodyData= req.body;
        const newPerson= new User(bodyData);
        const savedUser=await newPerson.save();
        res.status(200).json({message:"User Saved",data:savedUser})

    }
    catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }

})

router.get('/',async(req,res)=>{

    try{
        const getUserList= await User.find();
        return res.status(200).json({message:"User List Fetched",data:getUserList})


    }catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }

})


router.put("/:uid",async(req,res)=>{
    try{
        const uid= req.params.uid;
        const bodyData= req.body;
        const updatedUser= await User.findByIdAndUpdate(uid,bodyData,{new:true});
        if(!updatedUser)
        {
            return res.status(404).json({message:"User not found",data:null})
        }
        return res.status(200).json({message:"User updated",data:updatedUser});

    }catch(e){
               console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }
})


//write change password logic

router.put('/',async(req,res)=>{
    return res.status(200).json({message:"Under development",data:null})
})


export default router;