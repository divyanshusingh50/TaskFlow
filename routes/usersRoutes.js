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


router.put("/:uid",async(req,res)=>{
    try{
        const uid= req.params.uid;
        const bodyData= req.body;
        const updatedUser= await User.findByIdAndUpdate(uid,bodyData);
        if(!updatedUser)
        {
            res.status(404).json({message:"User not found"})
        }
        res.status(200).json(updatedUser);

    }catch(e){
               console.log(e)

    res.status(500).json({message:"Internal server error"});
    }
})


//write change password logic

router.put('/',async(req,res)=>{
    res.send(200).json({message:"Under development"})
})


export default router;