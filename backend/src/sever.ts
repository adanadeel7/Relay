import app from "./app";
import dotenv from "dotenv"
import cors from "cors"


dotenv.config()
const port = process.env.PORT || 8000 
const allowedOrigin = process.env.APP_URL?.replace(/\/+$/, "");


app.use(
    cors({
        origin: allowedOrigin || false, 
        credentials : true, 
        allowedHeaders: ["Content-Type", "Authorization","X-Requested-With"]
    })
)


app.listen(port, () => { 
    console.log(`Server is Running at ${port}`)
})



