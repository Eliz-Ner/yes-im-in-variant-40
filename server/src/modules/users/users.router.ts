import { Router } from "express";
import { changeUserRoleHandler, listEventsHandler, listUsersHandler, meHandler } from "./users.controller.js";
import { authenticate } from "../../middleware/auth.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { asyncHandler } from "../../lib/asyncHandler.js";

const router = Router();

router.get("/me", authenticate, asyncHandler(meHandler));

router.get("/", authenticate, authorizeRoles("admin"), asyncHandler(listUsersHandler));
router.put("/:id/role", authenticate, authorizeRoles("admin"), asyncHandler(changeUserRoleHandler));

export const usersRouter = router;

const eventsRoutes = Router();
eventsRoutes.get("/", authenticate, asyncHandler(listEventsHandler));
export const eventsRouter = eventsRoutes;
