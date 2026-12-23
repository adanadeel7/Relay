import crypto from "crypto"
import jwt from "jsonwebtoken"

export function createAccessToken(userId: string, tokenVersion: number) {

    const secret = process.env.JWT_ACCESS_SECRET

    if(!secret) throw new Error("JWT Access token not defined")

        return jwt.sign({sub:userId,tokenVersion},secret,{
            expiresIn:'30m',
            algorithm: 'HS256',
        })
 }


 
 
 
export function createRefreshToken(
  userId: string,
  tokenVersion: number,
 
) {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET is not defined");

  return jwt.sign(
    { sub: userId, tokenVersion, jti: crypto.randomUUID() },
    secret,
    {
      expiresIn: "7d",
      algorithm: "HS256",
    },
  );
}


export function verifyRefreshToken(token: string) {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET is not defined");

  return jwt.verify(token, secret, { algorithms: ["HS256"] }) as {
    sub: string;
    tokenVersion: number;
    jti?: string;
  };
}


export function verifyAccessToken(token: string) {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error("JWT_ACCESS_SECRET is not defined");

  return jwt.verify(token, secret, { algorithms: ["HS256"] }) as {
    sub: string;
    tokenVersion: number;
  };
}


