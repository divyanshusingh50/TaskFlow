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
            username:savedUser.email
        }
        const token= jwtMiddleware.generateToken(payload);
        res.status(200).json({message:"user created",user:savedUser,token:token})



    }
    catch(e){
                    console.log(e)

    res.status(500).json({e:"Internal server error"});

    }
})

router.get('/login',async(req,res)=>{
    try{
        const {username,password}= req.body;
        const user= await User.findOne({username:username});
        if(!user || !(await user.comparePasswords(password))){
            return res.status(401).json({error:"Invalid username or password"})
        }
        const payload={
            id:user.id,
            username:user.email
            
        }
        const token= jwtMiddleware.generateToken(payload);
        return res.json({token:token,user:user});


    }
    catch(e){
      console.error(e);
        return res.status(500).json({error:"Internal server error"})
    }
})

router.get('/profile',jwtMiddleware.jwtAUthMiddleware,async(req,res)=>{
    try{
        const userData= req.user;
        const UserId= userData.id;
        const user= await User.findById(UserId);
        res.status(200).json(user)


    }
    catch(e){
              console.error(e);
        return res.status(500).json({error:"Internal server error"})
    }
})
router.post('/logout', jwtMiddleware.jwtAUthMiddleware, async (req, res) => {
    try {
        return res.status(200).json({
            message: "User logged out successfully"
        });
    }
    catch (e) {
        console.error(e);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
});
export default router;