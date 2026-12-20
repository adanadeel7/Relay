import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";

const app = express();
const allowedOrigin = process.env.APP_URL?.replace(/\/+$/, "");

app.use(helmet());
app.use(
    cors({
        origin: allowedOrigin || false,
        credentials: true,
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    })
);
app.use(express.json());
app.use(cookieParser());




app.get("/health", (req,res) => { 
    res.json({
        status : "ok"
    })
} )


export default app 

