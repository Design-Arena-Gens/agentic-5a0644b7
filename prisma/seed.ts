import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@seguracel.local";

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existing) {
    const hashedPassword = await bcrypt.hash("Admin123!", 12);
    const owner = await prisma.user.create({
      data: {
        name: "Administrador General",
        email: adminEmail,
        phone: "+52-555-555-1234",
        hashedPassword,
        role: "OWNER",
        status: "ACTIVE",
        employeeCode: "OWN-001",
        position: "Dueño",
        securityPin: "7843",
        recoveryPhrase: "faro aldea colibri cuarzo"
      }
    });

    await prisma.user.createMany({
      data: [
        {
          name: "Laura Atención",
          email: "frontdesk@seguracel.local",
          phone: "+52-555-555-2001",
          hashedPassword,
          role: "FRONTDESK",
          status: "ACTIVE",
          employeeCode: "FD-101",
          position: "Recepción"
        },
        {
          name: "Carlos Técnico",
          email: "tech@seguracel.local",
          phone: "+52-555-555-3001",
          hashedPassword,
          role: "TECHNICIAN",
          status: "ACTIVE",
          employeeCode: "TEC-201",
          position: "Técnico Senior"
        },
        {
          name: "Diana Control",
          email: "auditor@seguracel.local",
          phone: "+52-555-555-4001",
          hashedPassword,
          role: "AUDITOR",
          status: "ACTIVE",
          employeeCode: "AUD-301",
          position: "Control Interno"
        }
      ]
    });

    await prisma.communicationTemplate.createMany({
      data: [
        {
          name: "Ingreso de equipo",
          channel: "WHATSAPP",
          trigger: "ORDER_CREATED",
          variables: "cliente,orden,fechaPrometida",
          body:
            "Hola {{cliente}}, tu equipo fue registrado con la orden {{orden}}. Fecha estimada de entrega: {{fechaPrometida}}. Sigue el estatus desde el portal del cliente o responde este mensaje para dudas."
        },
        {
          name: "Listo para entrega",
          channel: "WHATSAPP",
          trigger: "READY_FOR_PICKUP",
          variables: "cliente,orden,total",
          body:
            "Buenas noticias {{cliente}} 🎉. Tu reparación {{orden}} está finalizada. Monto final: {{total}} MXN. Presenta tu identificación y este código para retirar el equipo."
        },
        {
          name: "Seguimiento preventivo",
          channel: "WHATSAPP",
          trigger: "FOLLOW_UP",
          variables: "cliente,orden,dias",
          body:
            "Hola {{cliente}}, seguimos monitoreando tu orden {{orden}}. Llevamos {{dias}} días sin novedades, cuéntanos si necesitas algo o confirma que todo siga bien."
        }
      ]
    });

    await prisma.inventoryItem.createMany({
      data: [
        {
          name: "Pantalla OLED iPhone 12",
          sku: "IP12-OLED-BLK",
          category: "Pantallas",
          quantity: 15,
          location: "Estante A3",
          minLevel: 5,
          unitCost: 3800.0
        },
        {
          name: "Batería Samsung S21",
          sku: "SAM-S21-BATT",
          category: "Baterías",
          quantity: 10,
          location: "Estante B1",
          minLevel: 4,
          unitCost: 1200.0
        },
        {
          name: "Pegamento UV LOCA",
          sku: "ADH-UV-LOCA",
          category: "Consumibles",
          quantity: 6,
          location: "Laboratorio",
          minLevel: 3,
          unitCost: 250.0
        }
      ]
    });

    const customer = await prisma.customer.create({
      data: {
        fullName: "María Torres",
        email: "maria.torres@example.com",
        phone: "+52-555-555-7788",
        documentId: "INE-TRR-9987",
        documentType: "INE",
        address: "Av. Revolución 123, CDMX",
        preferredChannel: "WHATSAPP",
        notes: "Cliente recurrente, siempre solicita copia de contrato físico."
      }
    });

    const device = await prisma.device.create({
      data: {
        customerId: customer.id,
        brand: "Apple",
        model: "iPhone 12",
        serialNumber: "DX3J39F1K8Q",
        imei: "353915118912345",
        color: "Negro",
        storage: "128 GB",
        purchaseDate: new Date("2022-04-12"),
        warrantyUntil: new Date("2024-04-12"),
        physicalNotes: "Cristal frontal roto, pequeñas marcas laterales."
      }
    });

    const order = await prisma.repairOrder.create({
      data: {
        code: "ORD-0001",
        customerId: customer.id,
        deviceId: device.id,
        status: "DIAGNOSIS",
        priority: "HIGH",
        issueDescription: "No enciende y la pantalla presenta rayas verticales.",
        intakeFindings: "Equipo llega sin SIM ni memoria. Sello de garantía intacto.",
        quotedAmount: 6200,
        intakeUserId: owner.id,
        assignedUserId: (await prisma.user.findFirst({ where: { role: "TECHNICIAN" } }))?.id,
        promisedDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        warrantyDays: 90
      }
    });

    await prisma.repairChecklistItem.createMany({
      data: [
        {
          orderId: order.id,
          label: "Fotografías 360° del equipo",
          type: "INTAKE_PHOTO",
          isRequired: true,
          isCompleted: true,
          completedAt: new Date(),
          notes: "Se adjuntan 6 fotografías en la carpeta interna."
        },
        {
          orderId: order.id,
          label: "Test herramienta de diagnóstico",
          type: "SECURITY",
          isRequired: true
        },
        {
          orderId: order.id,
          label: "Checklist QA final",
          type: "QA_CHECK",
          isRequired: true
        }
      ]
    });

    await prisma.repairTimelineEvent.createMany({
      data: [
        {
          orderId: order.id,
          type: "STATUS_CHANGE",
          description: "Equipo registrado en sistema y asignado código.",
          createdById: owner.id
        },
        {
          orderId: order.id,
          type: "NOTE",
          description: "Cliente autorizó revisión previa sin costo.",
          createdById: owner.id
        }
      ]
    });

    await prisma.alert.createMany({
      data: [
        {
          orderId: order.id,
          type: "NO_STATUS_UPDATE",
          severity: "MEDIUM",
          message: "Han pasado 24 horas sin actualización de diagnóstico.",
          assignedToId: owner.id
        },
        {
          orderId: order.id,
          type: "LEGAL_FLAG",
          severity: "HIGH",
          message: "Cliente solicita contrato con detalle de responsabilidad por datos personales."
        }
      ]
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
