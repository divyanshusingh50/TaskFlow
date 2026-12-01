import express from 'express';
import Comment from '../models/comments.js';

const router= express.Router();

router.post('/:id/comments',async(req,res)=>{
    try{
        const data= req.body;
        const newData= new Comment(data)
        const savedComment= await newData.save()
        res.status(200).json({message:"Comment Created",data:savedComment})
    }
    catch(e){
    console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }

})

router.get('/:id/comments',async(req,res)=>{
    try{
        const savedComment= await Comment.find()
        return res.status(200).json({message:"Comments Fetched",data:savedComment})
    }
    catch(e){
    console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }

})

export default router;