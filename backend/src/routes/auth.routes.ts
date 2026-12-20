import express from "express"
import { validate } from "../middlewares/validate.middleware"
import { registerSchema, resendVerificationSchema } from "../schemas/auth.schema"
import { registerHandler, resendVerifcationHandler } from "../controllers/auth.controllers"

const authRouter = express.Router()

authRouter.post('/register', validate({body:registerSchema}),registerHandler)
authRouter.post('/resend-verification',validate({body : resendVerificationSchema}), resendVerifcationHandler)

export default authRouter