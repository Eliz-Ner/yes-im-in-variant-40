import type { Request, Response } from "express";
import { AppError } from "../../lib/errors.js";
import { applicationIdParamSchema } from "../applications/applications.schemas.js";
import { approvalDecisionSchema, stageCreateSchema, stageIdParamSchema } from "./approvals.schemas.js";
import { createStage, decide, deleteStage, getApprovalState, listStages } from "./approvals.service.js";

export const getApprovalsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const params = applicationIdParamSchema.parse(req.params);
  res.json({ status: "ok", data: await getApprovalState(params.id, req.user) });
};

export const decideHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const params = applicationIdParamSchema.parse(req.params);
  const input = approvalDecisionSchema.parse(req.body);
  res.status(201).json({ status: "ok", data: await decide(params.id, input, req.user) });
};

export const listStagesHandler = async (_req: Request, res: Response) => {
  res.json({ status: "ok", data: await listStages() });
};

export const createStageHandler = async (req: Request, res: Response) => {
  const input = stageCreateSchema.parse(req.body);
  res.status(201).json({ status: "ok", data: await createStage(input) });
};

export const deleteStageHandler = async (req: Request, res: Response) => {
  const params = stageIdParamSchema.parse(req.params);
  await deleteStage(params.id);
  res.status(204).send();
};
