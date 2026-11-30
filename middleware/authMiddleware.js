import jwt from "jsonwebtoken";


const jwtAUthMiddleware= (req,res,next)=>{
    const authorization= req.headers.authorization;
    if(!authorization) res.status(401).json({message:"Token not found"});

    const token = authorization.split(" ")[1];
    if(!token){
        return res.status(401).json({message:"Unauthorized"})
    }

    try{
        const secretKey="12345";
        const decoded= jwt.verify(token,secretKey)
        req.user= decoded
        next();

    }catch(e){
        console.error(e);
        res.status(401).json({error:"Invalid token"})
    }
}

const generateToken=(userData)=>{
    const secretKey= "12345";
    return jwt.sign(userData,secretKey,{expiresIn:30000})
}

export default {jwtAUthMiddleware,generateToken}