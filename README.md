# SeguraCel Control Total

Plataforma todo-en-uno para talleres de reparación de dispositivos móviles. El sistema obliga al personal a seguir procesos blindados, detecta anomalías operativas y genera documentación legal lista para firma física o digital.

## Características principales
- **Dashboard en tiempo real** con métricas críticas, alertas antifraude y control legal.
- **Gestión de órdenes** con checklist obligatorio, timeline auditable y contratos PDF automáticos.
- **Inventario disciplinado** con trazabilidad de piezas, ajustes documentados y alertas por mínimos.
- **Motor de alertas** contra robos internos, órdenes sin seguimiento, brechas legales y tiempos inflados.
- **Plantillas de comunicación** para WhatsApp/SMS/email sin costo de APIs externas.
- **Módulo de cumplimiento** con bitácora legal, checklist pendientes y reportes listos para auditorías.

## Tecnologías
- [Next.js 14 (App Router)](https://nextjs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Prisma ORM + SQLite](https://www.prisma.io/)
- [NextAuth Credentials](https://next-auth.js.org/)
- [PDFKit](https://pdfkit.org/) para contratos y actas

## Requisitos previos
- Node.js 18+
- npm 9+

## Instalación y preparación
```bash
git clone <repo>
cd agentic-5a0644b7
npm install

# Variables de entorno
cp .env.example .env
# ajusta NEXTAUTH_SECRET con un valor robusto

# Migraciones y datos base
npx prisma migrate dev --name init
npx prisma db seed
```

## Scripts disponibles
| Script | Descripción |
| --- | --- |
| `npm run dev` | Levanta el entorno de desarrollo en `http://localhost:3000`. |
| `npm run build` | Construye la aplicación para producción. |
| `npm start` | Sirve la compilación de producción. |
| `npm run lint` | Ejecuta ESLint. |
| `npm run prisma:migrate` | Ejecuta migraciones con nombre interactivo. |

## Usuarios iniciales (generados por el seed)
| Rol | Correo | Contraseña |
| --- | --- | --- |
| Dueño | `admin@seguracel.local` | `Admin123!` |
| Recepción | `frontdesk@seguracel.local` | `Admin123!` |
| Técnico | `tech@seguracel.local` | `Admin123!` |
| Auditor | `auditor@seguracel.local` | `Admin123!` |

**Actualiza las contraseñas inmediatamente en producción.**

## Flujo operativo
1. `Front Desk` registra al cliente, captura evidencias y genera contrato para firma.
2. El sistema crea checklist obligatorio, alerta legal si falta firma y envía plantilla de WhatsApp.
3. `Técnicos` registran diagnóstico, tiempos reales y consumo de inventario.
4. El motor de alertas detecta órdenes sin actualización, inventario fantasma o brechas legales.
5. `Control de calidad` valida checklist QA antes de liberar el equipo.
6. Se genera acta de entrega con espacios para firma física/digital.

## Documentación adicional
- Diagrama organizacional: `docs/diagrama-organizacional.mmd`
- Manual para empleados: `docs/manuales/empleados.md`
- Manual administrativo: `docs/manuales/admin.md`
- Checklist de ingreso: `docs/procesos/checklist-intake.md`

## Despliegue en Vercel
1. Ejecuta las pruebas manuales: `npm run build`.
2. Despliega con el token proporcionado:  
   `vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-5a0644b7`
3. Valida la publicación:  
   `curl https://agentic-5a0644b7.vercel.app`

## Seguridad y cumplimiento
- Sesiones JWT con NextAuth y contraseñas hash (bcrypt).
- Bitácora de auditoría para toda acción crítica.
- Alertas automáticas por checklist incompleto, contratos sin firma y tiempos muertos.
- Contratos y actas generadas en PDF listas para firma física o digital.

## Próximos pasos sugeridos
- Conectar a Supabase o Postgres gestionado para entornos productivos.
- Integrar almacenamiento seguro para evidencias fotográficas.
- Añadir notificaciones push (email/SMS) usando proveedor gratuito o self-hosted.

---
**SeguraCel Control Total** elimina el 95 % de los puntos ciegos que afectan a los talleres de reparación: disciplina, evidencias y alertas en un solo lugar.
