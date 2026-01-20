"use server";

import { z } from "zod";
import { prisma } from "@/lib/prismadb";
import { getCurrentSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const CreateItemSchema = z.object({
  name: z.string().min(3),
  sku: z.string().min(3),
  category: z.string().optional(),
  location: z.string().optional(),
  minLevel: z.string().optional(),
  unitCost: z.string().optional()
});

export async function createInventoryItemAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = CreateItemSchema.parse(raw);

  const item = await prisma.inventoryItem.create({
    data: {
      name: input.name,
      sku: input.sku,
      category: input.category,
      location: input.location,
      minLevel: input.minLevel ? parseInt(input.minLevel, 10) : 1,
      unitCost: input.unitCost ? parseFloat(input.unitCost) : null,
      quantity: 0
    }
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      entityType: "InventoryItem",
      entityId: item.id,
      action: "CREATE_INVENTORY_ITEM",
      current: JSON.stringify({
        name: item.name,
        sku: item.sku,
        minLevel: item.minLevel
      }),
      ipAddress: "127.0.0.1",
      userAgent: "system"
    }
  });

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  return { success: true };
}

const MovementSchema = z.object({
  itemId: z.string().cuid(),
  quantity: z.string(),
  type: z.enum(["RESTOCK", "CONSUME", "ADJUSTMENT"]),
  orderCode: z.string().optional(),
  note: z.string().optional()
});

export async function recordInventoryMovementAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = MovementSchema.parse(raw);
  const quantity = parseInt(input.quantity, 10);

  if (Number.isNaN(quantity)) {
    throw new Error("Cantidad inválida");
  }

  if (input.type !== "ADJUSTMENT" && quantity <= 0) {
    throw new Error("La cantidad debe ser mayor a cero");
  }

  const order = input.orderCode
    ? await prisma.repairOrder.findUnique({ where: { code: input.orderCode } })
    : null;

  const movement = await prisma.inventoryTransaction.create({
    data: {
      itemId: input.itemId,
      quantity,
      type: input.type,
      userId: session.user.id,
      orderId: order?.id,
      note: input.note
    },
    include: {
      item: true
    }
  });

  const item = await prisma.inventoryItem.update({
    where: { id: input.itemId },
    data: {
      quantity:
        input.type === "RESTOCK"
          ? { increment: quantity }
          : input.type === "CONSUME"
          ? { decrement: quantity }
          : { set: quantity },
      lastAuditDate: new Date()
    }
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      entityType: "InventoryTransaction",
      entityId: movement.id,
      action: `INVENTORY_${input.type}`,
      current: JSON.stringify({
        item: movement.item.name,
        quantity,
        type: input.type,
        orderCode: order?.code ?? null,
        resultingQuantity: item.quantity
      }),
      ipAddress: "127.0.0.1",
      userAgent: "system"
    }
  });

  if (input.type === "CONSUME" && order) {
    await prisma.auditLog.create({
      data: {
        orderId: order.id,
        userId: session.user.id,
        entityType: "RepairOrder",
        entityId: order.id,
        action: "INVENTORY_USAGE",
        current: JSON.stringify({
          sku: movement.item.sku,
          quantity,
          type: input.type
        }),
        ipAddress: "127.0.0.1",
        userAgent: "system"
      }
    });
  }

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
  return { success: true };
}
