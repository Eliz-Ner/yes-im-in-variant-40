import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../lib/errors.js";

export const meHandler = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized", "unauthorized");
  }
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, email: true, username: true, role: true, createdAt: true } });
  if (!user) {
    throw new AppError(404, "User not found", "not_found");
  }
  res.json({ status: "ok", data: user });
};

const userSelect = { id: true, email: true, username: true, role: true, createdAt: true } as const;

export const listUsersHandler = async (_req: Request, res: Response) => {
  const users = await prisma.user.findMany({ select: userSelect, orderBy: { createdAt: "asc" } });
  res.json({ status: "ok", data: users });
};

const roleBodySchema = z.object({ role: z.enum(["admin", "moderator", "user"]) });
const idParamSchema = z.object({ id: z.string().uuid() });

export const changeUserRoleHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const { id } = idParamSchema.parse(req.params);
  const { role } = roleBodySchema.parse(req.body);
  if (id === req.user.id) {
    throw new AppError(409, "Нельзя изменить собственную роль", "forbidden");
  }
  const exists = await prisma.user.findUnique({ where: { id } });
  if (!exists) throw new AppError(404, "User not found", "not_found");
  const user = await prisma.user.update({ where: { id }, data: { role }, select: userSelect });
  res.json({ status: "ok", data: user });
};

// Журнал событий: все смены статусов. Админ и модератор видят всё, пользователь только свои заявки.
export const listEventsHandler = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Unauthorized", "unauthorized");
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
  const where = req.user.role === "user" ? { application: { userId: req.user.id } } : {};
  const events = await prisma.statusHistory.findMany({
    where,
    take: limit,
    orderBy: { changedAt: "desc" },
    include: {
      fromStatus: true,
      toStatus: true,
      changedBy: { select: { id: true, username: true, role: true } },
      application: { select: { id: true, form: { select: { name: true } } } }
    }
  });
  res.json({ status: "ok", data: events });
};
