import express from 'express'
import Task from '../models/tasks.js'

const router = express.Router()

router.post('/',async(req,res)=>{
    try{
        const data= req.body;
        const newData= new Task(data)
        const savedTask= await newData.save()
        res.status(200).json({message:"Task Created",data:savedTask})
    }
    catch(e){
    console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }

})

router.get('/',async(req,res)=>{
    try{
       
        
        const tasks= await Task.find()
        return res.status(200).json({message:"Tasks Fetched",data:tasks})
    }
    catch(e){
    console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }

})

router.get('/:id',async(req,res)=>{

     try{
        const id= req.params.id

        const task= await Task.findById(id);
        if(!task){
            return res.status(404).json({message:"Not found",data:null})
        }
        return res.status(200).json({message:"Task fethched",data:task})


    }
    catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }


})
router.put('/:id',async(req,res)=>{

     try{
        const id= req.params.id
        const bodyData= req.body

        const task= await Task.findByIdAndUpdate(id,bodyData,{new:true});
        if(!task){
            return res.status(404).json({message:"Not found",data:null})
        }
        return res.status(200).json({message:"task updated",data:task})


    }
    catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }


})
router.delete('/:id',async(req,res)=>{

     try{
        const id= req.params.id
        

        const task= await Task.findByIdAndDelete(id);
        if(!task){
            return res.status(404).json({message:"Not found",data:null})
        }
        return res.status(200).json({message:"task deleted",data:task})


    }
    catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }


})

router.patch('/:id/status',async(req,res)=>{
    return res.status(200).json({message:"Under development",data:null}) //status update
})

router.patch('/:id/assign',async(req,res)=>{
    return res.status(200).json({message:"Under development",data:null}) //assign task
})

export default router