import { z } from "zod";
import { type Request, type Response } from "express";
import { asyncHandler } from "../../utils/http.js";
import { forceLogout, listUsers } from "./admin.service.js";

export const forceLogoutSchema = z.object({
  reason: z.string().min(1).max(280).default("Administrative action"),
});

export const listUsersHandler = asyncHandler(async (_req: Request, res: Response) => {
  const result = await listUsers();
  res.json(result);
});

export const forceLogoutHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = forceLogoutSchema.parse(req.body);
  const result = await forceLogout(req.params.id, input.reason);
  res.json({ message: "User force-logged out", ...result });
});
