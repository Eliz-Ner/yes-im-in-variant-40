import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";

type CurrentUser = { id: string; role: string };
type Decision = "approved" | "rejected";

const PENDING = "pending";
const APPROVED = "approved";
const REJECTED = "rejected";

// Модератор решает только свои этапы, администратор — любые.
const canDecideAtStage = (user: CurrentUser, approverRole: string) =>
  user.role === "admin" || (user.role === "moderator" && approverRole === "moderator");

export const listStages = () => prisma.approvalStage.findMany({ orderBy: { order: "asc" } });

export const createStage = async (input: { name: string; order: number; approverRole: "moderator" | "admin" }) => {
  const exists = await prisma.approvalStage.findFirst({ where: { name: input.name } });
  if (exists) throw new AppError(409, "Stage with this name already exists", "stage_exists");
  return prisma.approvalStage.create({ data: input });
};

export const deleteStage = async (id: string) => {
  const stage = await prisma.approvalStage.findUnique({ where: { id } });
  if (!stage) throw new AppError(404, "Stage not found", "not_found");
  const used = await prisma.approvalDecision.count({ where: { stageId: id } });
  if (used > 0) throw new AppError(409, "Stage already has decisions and cannot be deleted", "stage_in_use");
  await prisma.approvalStage.delete({ where: { id } });
};

// Состояние согласования заявки: этапы, принятые решения и текущий этап.
export const getApprovalState = async (applicationId: string, user: CurrentUser) => {
  const app = await prisma.application.findUnique({ where: { id: applicationId }, include: { status: true } });
  if (!app) throw new AppError(404, "Application not found", "not_found");
  if (user.role !== "admin" && user.role !== "moderator" && app.userId !== user.id) {
    throw new AppError(403, "Forbidden", "forbidden");
  }

  const [stages, decisions] = await Promise.all([
    listStages(),
    prisma.approvalDecision.findMany({
      where: { applicationId },
      include: { decidedBy: { select: { id: true, username: true } } }
    })
  ]);

  const byStage = new Map(decisions.map((d) => [d.stageId, d]));
  const wasRejected = decisions.some((d) => d.decision === "rejected");
  const waiting = app.status?.name === PENDING && !wasRejected;
  const current = waiting ? stages.find((s) => byStage.get(s.id)?.decision !== "approved") : undefined;

  return {
    applicationId,
    status: app.status?.name ?? null,
    currentStageId: current?.id ?? null,
    canDecide: Boolean(current) && app.userId !== user.id && canDecideAtStage(user, current!.approverRole),
    stages: stages.map((s) => ({ ...s, decision: byStage.get(s.id) ?? null }))
  };
};

export const decide = async (
  applicationId: string,
  input: { decision: Decision; comment?: string | null },
  user: CurrentUser
) => {
  const state = await getApprovalState(applicationId, user);
  const app = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!app) throw new AppError(404, "Application not found", "not_found");

  if (state.status !== PENDING) {
    throw new AppError(409, "Application is not waiting for approval", "not_pending");
  }
  const stage = state.stages.find((s) => s.id === state.currentStageId);
  if (!stage) throw new AppError(409, "No approval stage is waiting for a decision", "no_stage");
  if (app.userId === user.id) throw new AppError(403, "You cannot decide on your own application", "forbidden");
  if (!canDecideAtStage(user, stage.approverRole)) {
    throw new AppError(403, "This stage requires another role", "forbidden");
  }

  const isLast = state.stages[state.stages.length - 1].id === stage.id;
  const finalStatusName = input.decision === "rejected" ? REJECTED : isLast ? APPROVED : null;
  const finalStatus = finalStatusName ? await prisma.status.findFirst({ where: { name: finalStatusName } }) : null;
  if (finalStatusName && !finalStatus) {
    throw new AppError(400, `Status '${finalStatusName}' is not configured`, "invalid_status");
  }

  const historyComment =
    input.decision === "approved"
      ? `Этап «${stage.name}» согласован${input.comment ? `: ${input.comment}` : ""}`
      : `Этап «${stage.name}» отклонён: ${input.comment}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.approvalDecision.create({
        data: {
          applicationId,
          stageId: stage.id,
          decidedById: user.id,
          decision: input.decision,
          comment: input.comment ?? null
        }
      });
      if (finalStatus) {
        await tx.application.update({ where: { id: applicationId }, data: { statusId: finalStatus.id } });
      }
      await tx.statusHistory.create({
        data: {
          applicationId,
          fromStatusId: app.statusId,
          toStatusId: finalStatus?.id ?? app.statusId,
          changedById: user.id,
          comment: historyComment
        }
      });
    });
  } catch (err) {
    // Два согласующих нажали одновременно: уникальный индекс (заявка + этап) пропустит только одного.
    if ((err as { code?: string }).code === "P2002") {
      throw new AppError(409, "This stage has already been decided", "already_decided");
    }
    throw err;
  }

  logger.info({ applicationId, stageId: stage.id, userId: user.id, decision: input.decision }, "approval decision");
  return getApprovalState(applicationId, user);
};
