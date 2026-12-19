import {z} from "zod"


const registerSchema = z.object({
    email : z.string().email().max(254), 
    password : z.string().min(8).max(72), 
    name : z.string().trim().min(3).max(100),

}); 

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(72),
});

const forgotPasswordSchema = z.object({
  email: z.string().email().max(254),
});


const resendVerificationSchema = z.object({
  email: z.string().email().max(254),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1).max(1024),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1).max(256),
  password: z.string().min(8).max(72),
});

export {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resendVerificationSchema,
  verifyEmailSchema,
  resetPasswordSchema,
};
