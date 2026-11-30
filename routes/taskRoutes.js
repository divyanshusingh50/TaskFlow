import express from 'express'
import Task from '../models/tasks.js'

const router = express.Router()

router.post('/',async(req,res)=>{
    try{
        const data= req.body;
        const newData= new Task(data)
        const savedTask= await newData.save()
        res.status(200).json({message:"Task Created",task:savedTask})
    }
    catch(e){
    console.log(e)

    res.status(500).json({message:"Internal server error"});
    }

})

router.get('/',async(req,res)=>{
    try{
       
        
        const savedTask= await Task.find()
        res.status(200).json({message:"Tasks Fetched",task:tasks})
    }
    catch(e){
    console.log(e)

    res.status(500).json({message:"Internal server error"});
    }

})

router.get('/:id',async(req,res)=>{

     try{
        const id= req.params.id

        const task= await Task.findById(id);
        if(!task){
            res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:"Task fethched",task:task})


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }


})
router.put('/:id',async(req,res)=>{

     try{
        const id= req.params.id
        const bodyData= req.body

        const task= await Task.findByIdAndUpdate(id,bodyData);
        if(!task){
            res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:"task updated",task:task})


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }


})
router.delete('/:id',async(req,res)=>{

     try{
        const id= req.params.id
        

        const task= await Task.findByIdAndDelete(id);
        if(!task){
            res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:"task deleted"})


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }


})

router.patch('/:id/status',async(req,res)=>{
    res.send(200).json({message:"Under development"}) //status update
})

router.patch('/:id/assign',async(req,res)=>{
    res.send(200).json({message:"Under development"}) //assign task
})

export default router