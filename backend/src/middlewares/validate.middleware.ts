import type { RequestHandler } from "express"
import type { ZodType } from "zod"


export interface ValidateSchemas { 
    body ?: ZodType; 
    query?: ZodType; 
    params?: ZodType
}

export function validate(schemas : ValidateSchemas) : RequestHandler { 
    return (req,res,next) => { 
        const validated : Record<string,unknown> = {}

    if (schemas.body) {
      validated.body = schemas.body.parse(req.body);
    }

    if (schemas.query) {
      validated.query = schemas.query.parse(req.query);
    }

    if (schemas.params) {
      validated.params = schemas.params.parse(req.params);
    }

    res.locals.validated = validated;
    next();
  };

}
