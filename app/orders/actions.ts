"use server";

import { prisma } from "@/lib/prismadb";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";

const CreateOrderSchema = z.object({
  customerName: z.string().min(3),
  customerPhone: z.string().min(6),
  customerEmail: z.string().email().optional().or(z.literal("")),
  documentId: z.string().optional(),
  documentType: z.string().optional(),
  customerNotes: z.string().optional(),
  brand: z.string().min(2),
  model: z.string().min(1),
  imei: z.string().optional(),
  serialNumber: z.string().optional(),
  color: z.string().optional(),
  storage: z.string().optional(),
  issueDescription: z.string().min(10),
  intakeFindings: z.string().optional(),
  promisedDate: z.string().optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]),
  quotedAmount: z.string().optional(),
  requiresSignature: z.string().optional(),
  warrantyDays: z.string().optional(),
  technicianId: z.string().optional()
});

export async function createOrderAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = CreateOrderSchema.parse(raw);
  const promisedDate = input.promisedDate ? new Date(input.promisedDate) : undefined;
  const quotedAmount = input.quotedAmount ? parseFloat(input.quotedAmount) : undefined;
  const warrantyDays = input.warrantyDays ? parseInt(input.warrantyDays, 10) : 90;
  const requiresSignature = input.requiresSignature === "on";

  const existingCustomer = await prisma.customer.findFirst({
    where: {
      OR: [
        { phone: input.customerPhone },
        input.customerEmail ? { email: input.customerEmail } : undefined
      ].filter(Boolean) as any
    }
  });

  const customer =
    existingCustomer ??
    (await prisma.customer.create({
      data: {
        fullName: input.customerName,
        phone: input.customerPhone,
        email: input.customerEmail || null,
        documentId: input.documentId,
        documentType: input.documentType,
        notes: input.customerNotes,
        preferredChannel: "WHATSAPP"
      }
    }));

  const device = await prisma.device.create({
    data: {
      customerId: customer.id,
      brand: input.brand,
      model: input.model,
      imei: input.imei || null,
      serialNumber: input.serialNumber || null,
      color: input.color,
      storage: input.storage,
      physicalNotes: input.intakeFindings
    }
  });

  const lastOrder = await prisma.repairOrder.findFirst({
    orderBy: { createdAt: "desc" },
    select: { code: true }
  });

  const lastNumber = lastOrder?.code ? parseInt(lastOrder.code.split("-")[1] ?? "0", 10) : 0;
  const newCode = `ORD-${(lastNumber + 1).toString().padStart(4, "0")}`;

  const order = await prisma.repairOrder.create({
    data: {
      code: newCode,
      customerId: customer.id,
      deviceId: device.id,
      status: "INTAKE",
      priority: input.priority,
      issueDescription: input.issueDescription,
      intakeFindings: input.intakeFindings,
      quotedAmount,
      promisedDate,
      warrantyDays,
      requiresSignature,
      intakeUserId: session.user.id,
      assignedUserId: input.technicianId || null,
      checklistItems: {
        create: [
          {
            label: "Fotografías de evidencia (frente, espalda, laterales)",
            type: "INTAKE_PHOTO",
            isRequired: true
          },
          {
            label: "Entrega de accesorios documentada",
            type: "ACCESSORY",
            isRequired: true
          },
          {
            label: "Validación borrado de datos / responsabilidad del cliente",
            type: "SECURITY",
            isRequired: true
          },
          {
            label: "Checklist QA final con pruebas funcionales",
            type: "QA_CHECK",
            isRequired: true
          }
        ]
      },
      timeline: {
        create: [
          {
            type: "STATUS_CHANGE",
            description: "Orden creada y checklist inicial asignado.",
            createdById: session.user.id
          },
          {
            type: "NOTE",
            description: "Sistema generó contrato legal y plantillas de comunicación.",
            createdById: session.user.id
          }
        ]
      },
      alerts: {
        create: requiresSignature
          ? []
          : [
              {
                type: "LEGAL_FLAG",
                severity: "HIGH",
                message:
                  "Se detectó orden sin contrato firmado. El equipo no puede salir del taller sin evidencia."
              }
            ]
      }
    },
    include: {
      customer: true,
      assignedUser: true
    }
  });

  await prisma.serviceContract.create({
    data: {
      orderId: order.id,
      terms: defaultTerms(),
      warrantyClauses: warrantyClauses(warrantyDays),
      liabilityClauses: liabilityClauses()
    }
  });

  await prisma.communicationLog.create({
    data: {
      orderId: order.id,
      customerId: customer.id,
      userId: session.user.id,
      channel: "WHATSAPP",
      direction: "OUTBOUND",
      content: `Hola ${customer.fullName}, tu equipo quedó registrado con la orden ${order.code}. ${promisedDate ? `Compromiso de entrega: ${promisedDate.toLocaleString("es-MX")}.` : ""} Necesitamos tu firma física o digital para autorizar cualquier intervención.`,
      metadata: JSON.stringify({
        template: "ORDER_CREATED",
        generatedAt: new Date().toISOString()
      })
    }
  });

  await prisma.auditLog.create({
    data: {
      orderId: order.id,
      userId: session.user.id,
      entityType: "RepairOrder",
      entityId: order.id,
      action: "CREATE_ORDER",
      current: JSON.stringify({
        code: order.code,
        status: order.status,
        priority: order.priority,
        promisedDate: order.promisedDate ? order.promisedDate.toISOString() : null,
        assignedUser: order.assignedUser?.name ?? null
      }),
      ipAddress: "127.0.0.1",
      userAgent: "system"
    }
  });

  revalidatePath("/orders");
  revalidatePath("/dashboard");

  return {
    success: true,
    code: newCode
  };
}

function defaultTerms() {
  return `
1. El cliente declara que es propietario o cuenta con autorización formal del equipo ingresado y acepta la verificación de identidad.
2. El taller realizará diagnóstico exhaustivo documentando cada paso con fotografías, checklist y registro de partes manipuladas.
3. Todo equipo será resguardado en bóveda con sellos de seguridad. Cualquier anomalía se reportará dentro de las primeras 4 horas.
4. El cliente autoriza únicamente los trabajos descritos en la orden. Cualquier partida adicional se notificará por escrito.
5. Los datos personales y sensibles son responsabilidad del cliente. Se ofrecen protocolos de respaldo y borrado certificado con costo.
`;
}

const UpdateStatusSchema = z.object({
  orderId: z.string().cuid(),
  status: z.enum([
    "INTAKE",
    "DIAGNOSIS",
    "WAITING_PARTS",
    "IN_REPAIR",
    "QA",
    "READY_FOR_PICKUP",
    "DELIVERED",
    "CANCELLED",
    "ESCALATED"
  ]),
  note: z.string().optional(),
  hours: z.string().optional(),
  finalAmount: z.string().optional(),
  partsCost: z.string().optional()
});

export async function updateOrderStatusAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = UpdateStatusSchema.parse(raw);

  const hours = input.hours ? parseFloat(input.hours) : undefined;
  const partsCost = input.partsCost ? parseFloat(input.partsCost) : undefined;
  const finalAmount = input.finalAmount ? parseFloat(input.finalAmount) : undefined;

  const order = await prisma.repairOrder.update({
    where: { id: input.orderId },
    data: {
      status: input.status,
      laborHoursActual: hours,
      partsCost,
      finalAmount,
      timeline: {
        create: [
          {
            type: "STATUS_CHANGE",
            description: `Cambio de estado a ${input.status}${input.note ? ` · ${input.note}` : ""}`,
            createdById: session.user.id,
          metadata: JSON.stringify({
            hours,
            partsCost,
            finalAmount
          })
          }
        ]
      }
    },
    include: {
      customer: true
    }
  });

  if (input.status === "READY_FOR_PICKUP") {
    await prisma.communicationLog.create({
      data: {
        orderId: order.id,
        customerId: order.customerId,
        userId: session.user.id,
        channel: "WHATSAPP",
        direction: "OUTBOUND",
        content: `Hola ${order.customer.fullName}, tu orden ${order.code} está lista para entrega. Presenta tu identificación y firma el acta de conformidad. Total: ${
          finalAmount ? finalAmount.toFixed(2) : "por definir"
        } MXN.`,
        metadata: JSON.stringify({
          template: "READY_FOR_PICKUP",
          generatedAt: new Date().toISOString()
        })
      }
    });
  }

  revalidatePath(`/orders/${order.id}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");

  return { success: true };
}

const CompleteChecklistSchema = z.object({
  itemId: z.string().cuid(),
  notes: z.string().optional(),
  evidenceUrl: z.string().optional()
});

export async function completeChecklistItemAction(_: unknown, formData: FormData) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    throw new Error("No autorizado");
  }

  const raw = Object.fromEntries(formData.entries());
  const input = CompleteChecklistSchema.parse(raw);

  const item = await prisma.repairChecklistItem.update({
    where: { id: input.itemId },
    data: {
      isCompleted: true,
      completedAt: new Date(),
      completedBy: session.user.id,
      notes: input.notes,
      evidenceUrl: input.evidenceUrl
    },
    include: {
      order: {
        select: {
          id: true,
          customerId: true,
          customer: { select: { fullName: true } }
        }
      }
    }
  });

  await prisma.auditLog.create({
    data: {
      orderId: item.order.id,
      userId: session.user.id,
      entityType: "RepairChecklistItem",
      entityId: item.id,
      action: "COMPLETE_CHECKLIST_ITEM",
      current: JSON.stringify({
        label: item.label,
        completedBy: session.user.id,
        completedAt: new Date().toISOString()
      }),
      ipAddress: "127.0.0.1",
      userAgent: "system"
    }
  });

  revalidatePath(`/orders/${item.order.id}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");

  return { success: true };
}

function warrantyClauses(days: number) {
  return `
1. La garantía cubre únicamente la reparación y las piezas reemplazadas durante ${days} días naturales a partir de la fecha de entrega.
2. Se invalida garantía si el equipo presenta manipulación ajena, humedad, golpes o pruebas de intento de reparación no autorizada.
3. Para hacer válida la garantía, el cliente debe conservar el contrato firmado y el sello de seguridad intacto.
`;
}

function liabilityClauses() {
  return `
1. El taller no se hace responsable por accesorios no declarados ni por fallas adicionales no relacionadas con el servicio contratado.
2. El cliente firmante asume la responsabilidad legal y autoriza al taller a solicitar documentación adicional en caso de sospecha de robo o ilícito.
3. Cualquier disputa se resolverá conforme a las leyes mexicanas, designando la Ciudad de México como fuero competente.
`;
}
