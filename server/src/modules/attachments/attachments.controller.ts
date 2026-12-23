import type { Request, Response } from "express";
import {
  ALLOWED_MIME_TYPES,
  attachmentIdParamSchema,
  attachmentQuerySchema,
  attachmentUploadQuerySchema,
  MAX_FILE_SIZE
} from "./attachments.schemas.js";
import { createAttachment, deleteAttachment, getAttachment, getAttachmentFile, listAttachments } from "./attachments.service.js";
import { AppError } from "../../lib/errors.js";

export const listAttachmentsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const query = attachmentQuerySchema.parse(req.query);
  const attachments = await listAttachments(req.user, query);
  res.json({ status: "ok", data: attachments });
};

export const getAttachmentHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const params = attachmentIdParamSchema.parse(req.params);
  const attachment = await getAttachment(params.id, req.user);
  res.json({ status: "ok", data: attachment });
};

export const createAttachmentHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const query = attachmentUploadQuerySchema.parse(req.query);
  const mimeType = (req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType)) {
    throw new AppError(400, "Допустимы файлы PDF, DOC, DOCX, JPG и PNG.", "validation_failed");
  }
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    throw new AppError(400, "Файл не передан.", "validation_failed");
  }
  if (req.body.length > MAX_FILE_SIZE) {
    throw new AppError(400, "Размер файла не должен превышать 10 МБ.", "validation_failed");
  }
  const attachment = await createAttachment(
    { applicationId: query.applicationId, filename: query.filename, mimeType, content: req.body },
    req.user
  );
  res.status(201).json({ status: "ok", data: attachment });
};

export const deleteAttachmentHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const params = attachmentIdParamSchema.parse(req.params);
  await deleteAttachment(params.id, req.user);
  res.status(204).send();
};

export const downloadAttachmentHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const params = attachmentIdParamSchema.parse(req.params);
  const { attachment, fullPath } = await getAttachmentFile(params.id, req.user);
  res.type(attachment.mimeType);
  res.download(fullPath, attachment.filename);
};
