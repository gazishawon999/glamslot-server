import { AppError } from "../utils/app-error.js";

export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : source,
      message: issue.message,
    }));
    return next(new AppError("Validation failed.", 400, errors));
  }

  req.validated = { ...(req.validated ?? {}), [source]: result.data };
  return next();
};
