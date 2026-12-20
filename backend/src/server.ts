import dotenv from "dotenv"
import app from "./app";
import { ConnectDb } from "./config/db";


dotenv.config()
const port = process.env.PORT || 8000 


ConnectDb().then(()=> { 
    app.listen(port, () => { 
    console.log(`Server is Running at ${port}`)
})
})
.catch((err) => { 
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
})




