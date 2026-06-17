import { type NextFunction, type Request, type Response } from "express";
import { type ZodType } from "zod";

// Generic zod validation middleware factory. Validates body, query, or params
// against a schema and attaches the parsed (typed) value back to the request.
export function validate<T extends ZodType>(
  schema: T,
  location: "body" | "query" | "params" = "body",
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[location]);
    if (!result.success) {
      return next(result.error);
    }
    req[location] = result.data;
    next();
  };
}
