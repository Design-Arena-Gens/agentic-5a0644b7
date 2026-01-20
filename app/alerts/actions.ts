"use server";

import { prisma } from "@/lib/prismadb";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const ResolveSchema = z.object({
  alertId: z.string().cuid(),
  resolutionNote: z.string().min(5)
});

export async function resolveAlertAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = ResolveSchema.parse(raw);

  const alert = await prisma.alert.update({
    where: { id: input.alertId },
    data: {
      status: "RESOLVED",
      resolvedAt: new Date(),
      resolutionNote: input.resolutionNote
    },
    include: {
      order: true
    }
  });

  if (alert.orderId) {
    await prisma.auditLog.create({
      data: {
        orderId: alert.orderId,
        userId: session.user.id,
        entityType: "Alert",
        entityId: alert.id,
        action: "RESOLVE_ALERT",
        current: JSON.stringify({
          type: alert.type,
          severity: alert.severity,
          resolutionNote: input.resolutionNote
        }),
        ipAddress: "127.0.0.1",
        userAgent: "system"
      }
    });
  }

  revalidatePath("/alerts");
  revalidatePath("/dashboard");
  if (alert.orderId) {
    revalidatePath(`/orders/${alert.orderId}`);
  }

  return { success: true };
}

const AssignSchema = z.object({
  alertId: z.string().cuid(),
  userId: z.string().cuid()
});

export async function assignAlertAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = AssignSchema.parse(raw);

  await prisma.alert.update({
    where: { id: input.alertId },
    data: {
      assignedToId: input.userId,
      status: "ACKNOWLEDGED"
    }
  });

  revalidatePath("/alerts");
  revalidatePath("/dashboard");

  return { success: true };
}
