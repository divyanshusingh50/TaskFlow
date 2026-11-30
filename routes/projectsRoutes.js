import express from "express";
import Project from "../models/projects.js"

const router =express.Router();

router.post('/',async(req,res)=>{
    try{
        const projectBody= req.body;
        const newProject= new Project(projectBody);
        const savedProject= await newProject.save()
        res.status(200).json({message:"Project Saved",project:savedProject});


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }
})

router.get('/',async(req,res)=>{
     try{
       
        const savedProjects= await Project.find()
        res.status(200).json({message:"Projects List",project:savedProjects});


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }
})

router.get('/:id',async(req,res)=>{

     try{
        const id= req.params.id

        const project= await Project.findById(id);
        if(!project){
            res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:"Project fethched",project:project})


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

        const project= await Project.findByIdAndUpdate(id,bodyData);
        if(!project){
            res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:"Project updated",project:project})


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }


})
router.delete('/:id',async(req,res)=>{

     try{
        const id= req.params.id
        

        const project= await Project.findByIdAndDelete(id);
        if(!project){
            res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:"Project deleted"})


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error"});
    }


})

router.post('/:id/members',async(req,res)=>{
    res.send(200).json({message:"Under development"})
})
router.delete('/:id',async(req,res)=>{
    res.send(200).json({message:"Under development"})
})


export default router;