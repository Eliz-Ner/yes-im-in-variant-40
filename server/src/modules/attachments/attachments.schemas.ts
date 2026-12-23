import { z } from "zod";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png"
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Файл передаётся телом запроса, метаданные: applicationId и filename в query, тип файла в Content-Type.
export const attachmentUploadQuerySchema = z.object({
  applicationId: z.string().uuid({ message: "Выберите заявку." }),
  filename: z.string().trim().min(1, "Имя файла не может быть пустым.").max(255)
});

export const attachmentIdParamSchema = z.object({
  id: z.string().uuid()
});

export const attachmentQuerySchema = z.object({
  applicationId: z.string().uuid().optional()
});
