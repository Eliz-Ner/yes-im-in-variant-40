import { z } from "zod";

export const approvalDecisionSchema = z
  .object({
    decision: z.enum(["approved", "rejected"]),
    comment: z.string().trim().max(5000).optional().nullable()
  })
  .refine((v) => v.decision !== "rejected" || (v.comment ?? "").length >= 3, {
    message: "Укажите причину отклонения (не короче 3 символов).",
    path: ["comment"]
  });

export const stageCreateSchema = z.object({
  name: z.string().trim().min(1, "Введите название этапа.").max(100),
  order: z.number().int().min(1).max(100),
  approverRole: z.enum(["moderator", "admin"])
});

export const stageIdParamSchema = z.object({
  id: z.string().uuid()
});
