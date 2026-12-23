import express, { Router } from "express";
import { authenticate } from "../../middleware/auth.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import {
  createAttachmentHandler,
  deleteAttachmentHandler,
  downloadAttachmentHandler,
  getAttachmentHandler,
  listAttachmentsHandler
} from "./attachments.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", asyncHandler(listAttachmentsHandler));
router.get("/:id", asyncHandler(getAttachmentHandler));
router.get("/:id/download", asyncHandler(downloadAttachmentHandler));
// Загрузка файла: тело запроса принимается как есть (бинарные данные), без JSON-разбора.
router.post(
  "/",
  express.raw({ type: () => true, limit: "10mb" }),
  asyncHandler(createAttachmentHandler)
);
router.delete("/:id", asyncHandler(deleteAttachmentHandler));

export const attachmentsRouter = router;
