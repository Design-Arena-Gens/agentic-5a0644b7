import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prismadb";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const order = await prisma.repairOrder.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      device: true,
      assignedUser: true,
      checklistItems: true
    }
  });

  if (!order) {
    return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 });
  }

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(chunk));

  doc.fontSize(18).text("Acta de entrega y conformidad", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Orden: ${order.code}`);
  doc.text(`Fecha: ${new Date().toLocaleString("es-MX")}`);
  doc.text(`Cliente: ${order.customer.fullName}`);
  doc.text(`Equipo: ${order.device.brand} ${order.device.model}`);
  doc.moveDown();

  doc.font("Helvetica-Bold").text("Checklist obligatorio completado:");
  doc.moveDown(0.5);
  order.checklistItems.forEach((item, index) => {
    doc
      .font("Helvetica")
      .text(`${index + 1}. ${item.label} - ${item.isCompleted ? "COMPLETO" : "PENDIENTE"}`, { indent: 20 });
    if (item.notes) {
      doc.font("Helvetica-Oblique").text(`Notas: ${item.notes}`, { indent: 40 });
    }
  });

  doc.moveDown();
  doc.font("Helvetica-Bold").text("Condiciones de entrega:");
  doc.moveDown(0.5);
  doc.font("Helvetica").text(
    "• El cliente revisó el funcionamiento del equipo y confirma que la reparación se ejecutó a satisfacción."
  );
  doc.font("Helvetica").text("• Se explicaron garantías y tiempos de respuesta ante futuras incidencias.");
  doc.font("Helvetica").text("• El cliente recibió factura o nota de venta correspondiente.");
  doc.moveDown();
  doc.font("Helvetica").text(
    "Observaciones adicionales: ________________________________________________________________"
  );
  doc.text("__________________________________________________________________________________________");
  doc.moveDown(2);
  doc.font("Helvetica-Bold").text("Firmas obligatorias:");
  doc.moveDown();
  doc.font("Helvetica").text("Cliente / Propietario:");
  doc.text("Firma: _____________________________________________");
  doc.moveDown();
  doc.text("Técnico responsable:");
  doc.text(`Nombre: ${order.assignedUser?.name ?? "Por asignar"}`);
  doc.text("Firma: _____________________________________________");

  doc.end();
  await new Promise<void>((resolve) => doc.on("end", resolve));
  const pdf = Buffer.concat(chunks);

  return new NextResponse(pdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename=${order.code}-acta-entrega.pdf`,
      "Content-Length": pdf.length.toString()
    }
  });
}
