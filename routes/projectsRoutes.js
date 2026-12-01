import express from "express";
import mongoose from "mongoose";
import Project from "../models/projects.js";
import User from "../models/users.js";

const router =express.Router();

router.post('/',async(req,res)=>{
    try{
        const projectBody= req.body;
        const newProject= new Project(projectBody);
        const savedProject= await newProject.save()
        res.status(200).json({message:"Project Saved",data:savedProject});


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error",data:null});
    }
})

router.get('/',async(req,res)=>{
     try{
       
        const savedProjects= await Project.find()
        res.status(200).json({message:"Projects List",data:savedProjects});


    }
    catch(e){
          console.log(e)

    res.status(500).json({message:"Internal server error",data:null});
    }
})

router.get('/:id',async(req,res)=>{

     try{
        const id= req.params.id

        const project= await Project.findById(id);
        if(!project){
            return res.status(404).json({message:"Not found",data:null})
        }
        return res.status(200).json({message:"Project fethched",data:project})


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

        const project= await Project.findByIdAndUpdate(id,bodyData,{new:true});
        if(!project){
            return res.status(404).json({message:"Not found",data:null})
        }
        return res.status(200).json({message:"Project updated",data:project})


    }
    catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }


})
router.delete('/:id',async(req,res)=>{

     try{
        const id= req.params.id
        

        const project= await Project.findByIdAndDelete(id);
        if(!project){
            return res.status(404).json({message:"Not found",data:null})
        }
        return res.status(200).json({message:"Project deleted",data:project})


    }
    catch(e){
          console.log(e)

    return res.status(500).json({message:"Internal server error",data:null});
    }


})

router.post('/:id/members', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.body.userId || req.body.memberId;

        if (!userId) {
            return res.status(400).json({ message: "userId is required", data: null });
        }

        if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid project id or userId", data: null });
        }

        const [project, user] = await Promise.all([
            Project.findById(id),
            User.findById(userId),
        ]);

        if (!project) {
            return res.status(404).json({ message: "Project not found", data: null });
        }

        if (!user) {
            return res.status(404).json({ message: "User not found", data: null });
        }

        if (project.owner.toString() === userId) {
            return res.status(400).json({ message: "User is already the project owner", data: null });
        }

        if (project.members.some((memberId) => memberId.toString() === userId)) {
            return res.status(400).json({ message: "User is already a member of this project", data: null });
        }

        project.members.push(userId);
        const updatedProject = await project.save();

        return res.status(200).json({ message: "Member added", data: updatedProject });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.delete('/:id/members/:userId', async (req, res) => {
    try {
        const { id, userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid project id or userId", data: null });
        }

        const project = await Project.findById(id);
        if (!project) {
            return res.status(404).json({ message: "Project not found", data: null });
        }

        if (project.owner.toString() === userId) {
            return res.status(400).json({ message: "Cannot remove project owner", data: null });
        }

        const isMember = project.members.some((memberId) => memberId.toString() === userId);
        if (!isMember) {
            return res.status(404).json({ message: "Member not found in project", data: null });
        }

        project.members = project.members.filter((memberId) => memberId.toString() !== userId);
        const updatedProject = await project.save();

        return res.status(200).json({ message: "Member removed", data: updatedProject });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});


export default router;