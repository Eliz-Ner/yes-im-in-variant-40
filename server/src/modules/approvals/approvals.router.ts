import { Router } from "express";
import { authenticate } from "../../middleware/auth.js";
import { authorizeRoles } from "../../middleware/authorize.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { createStageHandler, deleteStageHandler, listStagesHandler } from "./approvals.controller.js";

const router = Router();

router.get("/", authenticate, asyncHandler(listStagesHandler));
router.post("/", authenticate, authorizeRoles("admin"), asyncHandler(createStageHandler));
router.delete("/:id", authenticate, authorizeRoles("admin"), asyncHandler(deleteStageHandler));

export const approvalStagesRouter = router;
