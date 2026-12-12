import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

export async function lerConfiguracoes() {
  return prisma.settings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
}
