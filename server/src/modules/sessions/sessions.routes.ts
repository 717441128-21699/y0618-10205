import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  listSessionsHandler,
  logoutEverywhereHandler,
  revokeOtherSessionsHandler,
  revokeSessionHandler,
} from "./sessions.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listSessionsHandler);
router.delete("/others", revokeOtherSessionsHandler);
router.delete("/all", logoutEverywhereHandler);
router.delete("/:id", revokeSessionHandler);

export default router;
