import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prismadb";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const order = await prisma.repairOrder.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      device: true,
      intakeUser: true,
      assignedUser: true,
      contracts: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });

  if (!order) {
    return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 });
  }

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks: Buffer[] = [];

  doc.on("data", (chunk) => chunks.push(chunk));

  const latestContract = order.contracts[0];

  doc.fontSize(18).text("Contrato de recepción y blindaje legal", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Código de orden: ${order.code}`);
  doc.text(`Fecha de generación: ${new Date().toLocaleString("es-MX")}`);
  doc.text(`Cliente: ${order.customer.fullName}`);
  doc.text(`Teléfono: ${order.customer.phone}`);
  doc.text(`Documento: ${order.customer.documentType ?? "N/A"} · ${order.customer.documentId ?? "N/A"}`);
  doc.moveDown();
  doc.text(`Equipo: ${order.device.brand} ${order.device.model}`);
  doc.text(`IMEI: ${order.device.imei ?? "N/A"} · Serie: ${order.device.serialNumber ?? "N/A"}`);
  doc.text(`Color: ${order.device.color ?? "N/A"} · Almacenamiento: ${order.device.storage ?? "N/A"}`);
  doc.moveDown();
  doc.text("Descripción del problema reportado:");
  doc.font("Helvetica-Oblique").text(order.issueDescription, { indent: 20 });
  doc.moveDown();
  if (order.intakeFindings) {
    doc.font("Helvetica").text("Hallazgos en recepción:");
    doc.font("Helvetica-Oblique").text(order.intakeFindings, { indent: 20 });
    doc.moveDown();
  }

  doc.font("Helvetica-Bold").text("Cláusulas principales:", { underline: true });
  doc.moveDown(0.5);
  doc.font("Helvetica").text(latestContract?.terms ?? defaultTerms(), { align: "justify" });
  doc.moveDown();
  doc.font("Helvetica-Bold").text("Garantías:", { underline: true });
  doc.moveDown(0.5);
  doc.font("Helvetica").text(latestContract?.warrantyClauses ?? warrantyClauses(order.warrantyDays), {
    align: "justify"
  });
  doc.moveDown();
  doc.font("Helvetica-Bold").text("Responsabilidad y aspectos legales:", { underline: true });
  doc.moveDown(0.5);
  doc.font("Helvetica").text(latestContract?.liabilityClauses ?? liabilityClauses(), { align: "justify" });

  doc.moveDown(2);
  doc.font("Helvetica-Bold").text("Firmas y aceptación:");
  doc.moveDown();
  doc.font("Helvetica").text("Cliente / Propietario del equipo:", { continued: true });
  doc.text(" _____________________________________________");
  doc.text("Identificación presentada:");
  doc.text("_____________________________________________");
  doc.moveDown();
  doc.text(`Responsable de recepción: ${order.intakeUser.name}`);
  doc.text("Firma: _____________________________________________");
  doc.moveDown();
  doc.text(
    "Este documento puede firmarse de manera física o digital. Cualquier modificación debe registrarse en el sistema para conservar su validez legal."
  );

  doc.end();

  await new Promise<void>((resolve) => {
    doc.on("end", () => resolve());
  });

  const pdf = Buffer.concat(chunks);

  return new NextResponse(pdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename=${order.code}-contrato.pdf`,
      "Content-Length": pdf.length.toString()
    }
  });
}

function defaultTerms() {
  return `
1. El cliente declara que es propietario del equipo y entrega voluntariamente el dispositivo al taller SEGURACEL.
2. El taller documentará con fotografías y checklist el estado inicial para prevenir reclamaciones posteriores.
3. Ningún técnico podrá intervenir el equipo sin contar con este contrato firmado y checklist completo.
4. Cualquier refacción adicional será cotizada y aprobada por escrito vía WhatsApp o correo corporativo.
5. El cliente acepta las políticas de privacidad y manejo de datos sensibles del taller.
`;
}

function warrantyClauses(days: number) {
  return `
1. Garantía limitada a ${days} días naturales sobre la reparación realizada y piezas reemplazadas.
2. La garantía no cubre fallas por golpes, humedad, mal uso o intervención de terceros.
3. Para hacerla válida se requiere presentar este documento y comprobantes de pago.
`;
}

function liabilityClauses() {
  return `
1. El cliente libera al taller de responsabilidad por información no respaldada o protegida.
2. El taller notificará a las autoridades cualquier indicio de equipo ilícito, conservando evidencias.
3. En caso de controversia, ambas partes se someten a la jurisdicción de la Ciudad de México.
`;
}
