import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import errorHandler from "./middlewares/errorHandler";
import { AppError } from "./errors/AppErrors";
import authRouter from "./routes/auth.routes";
import orgRouter from "./routes/org.routes";
import { workflowRouter } from "./routes/workflow.routes";
import hooksRoutes from "./routes/hooks.routes";
import executionsRoutes from "./routes/executions.routes";
import credentialRoutes from "./routes/credential.routes";


const app = express();
const allowedOrigin = process.env.APP_URL?.replace(/\/+$/, "");

app.use(helmet());
app.use(
    cors({
        origin: allowedOrigin || false,
        credentials: true,
        allowedHeaders: [
            "Content-Type",
            "Authorization",
            "X-Requested-With",
            "x-org-id",
        ],
    })
);
app.use(express.json());
app.use(cookieParser());




app.get("/health", (req,res) => { 
    res.json({
        status : "ok"
    })
} )
app.use('/api/auth',authRouter)
app.use("/api/orgs", orgRouter);
app.use("/api/workflows", workflowRouter);
app.use("/hooks", hooksRoutes);
app.use("/api/executions", executionsRoutes);
app.use("/api/credentials", credentialRoutes);


app.use((req, _res, next) => {
    next(
        new AppError(
            `Route not found: ${req.method} ${req.originalUrl}`,
            404,
            "ROUTE_NOT_FOUND",
        ),
    );
});



app.use(errorHandler)

export default app 

