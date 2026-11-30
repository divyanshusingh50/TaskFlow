import passport from "passport";
import passportlocal from "passport-local"
const LocalStrategy = passportlocal.Strategy
import Person  from "./models/users.js";

passport.use(new LocalStrategy(async (USERNAME,PASSWORD,done)=>{
    try{
        console.log("Recieved Cred:",USERNAME,PASSWORD);
        const user= await Person.findOne({username:USERNAME});
        if(!user){
            return done(null,false,{message:"Invalid username"})
        }
        const isPasswordMatch= await user.comparePassword(PASSWORD)
        if(isPasswordMatch){
            return done(null,user);
        }
        else{
            return done(null,false,{message:"Invalid password"})
        }

    }
    catch(e){
            return done(e);

    }
}))
export default passport