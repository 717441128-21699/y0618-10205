import { Router } from "express";
import { requireAuth, requireAdmin } from "../../middleware/auth.middleware.js";
import { forceLogoutHandler, listUsersHandler } from "./admin.controller.js";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/users", listUsersHandler);
router.post("/users/:id/force-logout", forceLogoutHandler);

export default router;
