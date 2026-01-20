"use server";

import { z } from "zod";
import { prisma } from "@/lib/prismadb";
import { getCurrentSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const TemplateSchema = z.object({
  name: z.string().min(3),
  channel: z.enum(["WHATSAPP", "SMS", "EMAIL", "IN_APP"]),
  trigger: z.enum([
    "ORDER_CREATED",
    "ESTIMATE_READY",
    "NEEDS_APPROVAL",
    "READY_FOR_PICKUP",
    "IDLE_ALERT",
    "FOLLOW_UP",
    "CUSTOM"
  ]),
  language: z.string().optional(),
  body: z.string().min(10),
  variables: z.string().optional()
});

export async function createTemplateAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = TemplateSchema.parse(raw);

  await prisma.communicationTemplate.create({
    data: {
      name: input.name,
      channel: input.channel,
      trigger: input.trigger,
      language: input.language || "es",
      body: input.body,
      variables: input.variables
        ? input.variables
            .split(",")
            .map((variable) => variable.trim())
            .filter(Boolean)
            .join(",")
        : null
    }
  });

  revalidatePath("/communications");
  return { success: true };
}

const ToggleSchema = z.object({
  templateId: z.string().cuid(),
  active: z.string()
});

export async function toggleTemplateAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = ToggleSchema.parse(raw);

  await prisma.communicationTemplate.update({
    where: { id: input.templateId },
    data: {
      active: input.active === "true"
    }
  });

  revalidatePath("/communications");
  return { success: true };
}
