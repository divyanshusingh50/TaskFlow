import express from "express";
import User from "../models/users.js"
const router= express.Router();

router.post('/',async(req,res)=>{

    try{
        const bodyData= req.body;
        const newPerson= new User(bodyData);
        const savedUser=await newPerson.save();
        res.status(200).json({message:"User Saved",person:savedUser})

    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }

})

router.get('/',async(req,res)=>{

    try{
        const getUserist= await User.find();
        res.status(200).json({message:"User List Fetched",personList:getUserList})


    }catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }

})

export default router;