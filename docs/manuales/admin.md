# Manual administrativo SeguraCel

## 1. Preparación inicial
- Configura variables de entorno (`NEXTAUTH_SECRET`) y ejecuta `npm run prisma:migrate`.
- Ejecuta `npx prisma db seed` para crear usuarios y datos de ejemplo.
- Asigna contraseñas seguras y distribuye códigos de empleado únicos.

## 2. Roles y permisos
- **Dueño / OWNER:** acceso total a dashboard, alertas, configuración y auditorías.
- **FrontDesk:** puede crear órdenes, gestionar clientes y cargar documentación.
- **Technician:** solo edita órdenes asignadas y registra uso de inventario.
- **QA:** autoriza entregas y controla checklist de calidad.
- **Auditor:** revisa bitácoras, contratos y movimientos; no puede alterar datos operativos.

## 3. Dashboard operativo
- Monitorea métricas clave: órdenes activas, alertas críticas, inventario en riesgo e ingresos.
- Prioriza tarjetas en rojo (alertas y órdenes sin actualización).
- Revisa pendientes legales y de checklist antes de autorizar entregas.

## 4. Inventario
- Crea artículos con SKU únicos y niveles mínimos.
- Usa “Restock” para entradas, “Consume” para salidas ligadas a una orden y “Adjustment” para ajustar al conteo real.
- El sistema genera alertas cuando un artículo cae por debajo del mínimo o hay inconsistencias.

## 5. Contratos y documentos
- Cada orden genera contrato PDF listo para firma física o digital; almacena copias firmadas en almacenamiento seguro.
- Genera el acta de entrega desde la vista de la orden antes de entregar equipos.
- Mantén actualizadas las cláusulas legales según asesoría externa.

## 6. Comunicaciones
- Define plantillas oficiales por disparador (ingreso, cotización, listo para entrega, seguimiento).
- Supervisar el log para confirmar que se envían mensajes en tiempo y forma.
- Desactiva plantillas que ya no apliquen para evitar mensajes contradictorios.

## 7. Alertas y auditoría
- Revisa el centro de alertas cada hora.
- Asigna responsables y exige resolución con evidencia.
- El módulo de cumplimiento muestra checklist pendientes y alertas legales vigentes.
- Exporta bitácoras desde la vista de auditoría ante revisiones externas.

## 8. Seguridad y legal
- Cambia el NEXTAUTH_SECRET periódicamente y rota contraseñas de empleados.
- Documenta protocolos de actuación ante robos, manipulación de datos o reclamaciones.
- Conserva contratos firmados y actas de entrega durante al menos 2 años.
- Coordina revisiones mensuales con el auditor interno.
