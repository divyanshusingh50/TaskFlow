import express from "express"
import User from '../models/users.js'
import jwtMiddleware from "../middleware/authMiddleware.js"
import { appendFile } from "node:fs";

const router= express.Router();

router.post('/signup',async(req,res)=>{
    try{
        const userData= req.body;
        const newUser=  User(userData);
        const savedUser= await newUser.save();

        console.log("User Saved")
        const payload={
            id:savedUser.id,
            email:savedUser.email
        }
        const token= jwtMiddleware.generateToken(payload);
        return res.status(200).json({message:"user created",data:{user:savedUser,token:token}})



    }
    catch(e){
                    console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});

    }
})

router.post('/login',async(req,res)=>{
    try{
        console.log("Login route hit")
        const data =req.body;
                console.log(data)

        const {email,password} = data;
                        console.log(email)

        const user= await User.findOne({email:email});
        if(!user || !(await user.comparePasswords(password))){
            return res.status(401).json({message:"Invalid email or password",data:null})
        }
        const payload={
            id:user.id,
            email:user.email
            
        }
        const token= jwtMiddleware.generateToken(payload);
        return res.status(200).json({message:"Login successful",data:{accessToken:token,user:user}});


    }
    catch(e){
      console.error(e);
        return res.status(500).json({message:"Internal server error",data:null})
    }
})

router.get('/me',jwtMiddleware.jwtAUthMiddleware,async(req,res)=>{
    try{
        const userData= req.user;
        const UserId= userData.id;
        const user= await User.findById(UserId);
        return res.status(200).json({message:"User fetched",data:user})


    }
    catch(e){
              console.error(e);
        return res.status(500).json({message:"Internal server error",data:null})
    }
})
router.post('/logout', jwtMiddleware.jwtAUthMiddleware, async (req, res) => {
    try {
        return res.status(200).json({
            message: "User logged out successfully",
            data: null
        });
    }
    catch (e) {
        console.error(e);
        return res.status(500).json({
            message: "Internal server error",
            data: null
        });
    }
});
export default router;