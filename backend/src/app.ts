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
const configuredOrigin = process.env.APP_URL?.trim().replace(/\/+$/, "");
const devOrigins = new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]);
if (configuredOrigin) {
    devOrigins.add(configuredOrigin);
}

const corsOptions: cors.CorsOptions = {
    origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (configuredOrigin && origin === configuredOrigin) {
            return callback(null, true);
        }
        if (process.env.NODE_ENV !== "production" && devOrigins.has(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "x-org-id",
    ],
};

app.use(cors(corsOptions));
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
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

