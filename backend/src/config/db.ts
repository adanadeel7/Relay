import mongoose from "mongoose";


export async function ConnectDb() {
    try { 
        const mongoUri = process.env.MONGOURI; 

        if(!mongoUri) { 
             throw new Error("MONGOURI is not defined in environment")
        }

        await mongoose.connect(mongoUri)
    } catch(error) { 
         console.error("MongoDB connection error:", error);
        process.exit(1);
    }

    
}


