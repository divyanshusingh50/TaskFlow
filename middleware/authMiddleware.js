import jwt from "jsonwebtoken";


const jwtAUthMiddleware= (req,res,next)=>{
    const authorization= req.headers.authorization;
    if(!authorization) return res.status(401).json({message:"Token not found",data:null});

    const token = authorization.split(" ")[1];
    if(!token){
        return res.status(401).json({message:"Unauthorized",data:null})
    }

    try{
        const secretKey="12345";
        const decoded= jwt.verify(token,secretKey)
        req.user= decoded
        next();

    }catch(e){
        console.error(e);
        return res.status(401).json({message:"Invalid token",data:null})
    }
}

const generateToken=(userData)=>{
    const secretKey= "12345";
    return jwt.sign(userData,secretKey,{expiresIn:30000})
}

export default {jwtAUthMiddleware,generateToken}