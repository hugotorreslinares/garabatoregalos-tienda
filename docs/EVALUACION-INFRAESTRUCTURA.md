# Evaluación de infraestructura: mantener, Google Cloud o AWS

Documento de requerimientos técnicos y estimado de trabajo para pasar de una tienda única a una plataforma multi-vendedor en producción.

Fecha de los precios de referencia: 7 de diciembre de 2026. Las cifras de AWS y Google Cloud no están verificadas; se deben cotizar antes de decidir.

## 1. Alcance

- Multi-vendedor: unos 100 vendedores, cada uno con al menos 50 productos (≈5.000 productos).
- Compradores: miles de usuarios; se asume ~100.000 visitas y ~1.000 pedidos pagados al mes como escenario base.
- Vendedores con su propio panel: productos, pedidos, ventas, vistas y carritos sin terminar.
- Pagos con Wompi (Colombia), con pedidos divididos por vendedor.

## 2. Requerimientos técnicos

### 2.1 Funcionales de la plataforma

| ID  | Requerimiento                                                | Estado actual                     |
| --- | ------------------------------------------------------------ | --------------------------------- |
| F1  | Roles: cliente, vendedor y administrador de plataforma       | Solo cliente y admin global       |
| F2  | Aislamiento de datos entre vendedores                        | No existe                         |
| F3  | Pedidos divididos por vendedor en un mismo checkout          | No existe                         |
| F4  | Pagos con reparto por vendedor (cuentas o liquidación)       | Cuenta única de Wompi             |
| F5  | Analítica por vendedor: ventas, vistas, carritos abandonados | Solo ventas globales              |
| F6  | Perfil público por vendedor con SEO                          | No existe                         |
| F7  | Búsqueda y paginación en servidor                            | Catálogo completo en el navegador |

### 2.2 No funcionales

| ID  | Requerimiento                                                 | Objetivo sugerido                                       |
| --- | ------------------------------------------------------------- | ------------------------------------------------------- |
| N1  | Disponibilidad                                                | 99,9% mensual; 99,5% si el cliente acepta menos         |
| N2  | Pérdida máxima de datos (RPO)                                 | 5 minutos                                               |
| N3  | Tiempo de recuperación (RTO)                                  | 1 hora                                                  |
| N4  | Respaldos con restauración probada                            | Trimestral                                              |
| N5  | Seguridad por vendedor                                        | Pruebas automáticas de RLS o equivalente en cada cambio |
| N6  | Cumplimiento de datos personales (Ley 1581 de 2012, Colombia) | Aviso, consentimiento y derechos ARCO                   |
| N7  | Certificaciones                                               | SOC2 si un cliente corporativo lo exige                 |
| N8  | Observabilidad                                                | Errores, latencia y alertas de checkout y webhooks      |
| N9  | Pruebas en CI                                                 | Esquema, RLS, checkout y flujo de pago                  |
| N10 | Entornos                                                      | Producción y staging separados                          |

## 3. Opciones a evaluar

### Opción A: mantener la infraestructura actual

- Vercel (aplicación), Supabase (Postgres, Auth, Storage), Cloudflare Images, Upstash, Resend, Sentry, Wompi.
- Ventajas: ya funciona, menor carga operativa, equipo pequeño.
- Desventajas: dependencia de proveedores; límites de plan; Supabase Team para SOC2.

### Opción B: Google Cloud

- Cloud Run (aplicación en contenedor), Cloud SQL PostgreSQL (alta disponibilidad, recuperación a un punto en el tiempo), Cloud Storage con Cloud CDN, Memorystore (Redis), Identity Platform (autenticación), Secret Manager, Cloud Armor, Cloud Logging y Monitoring.
- Región en Sudamérica: São Paulo y Santiago.
- Desventajas: se pierden RLS, Auth y SDK de Supabase; hay que reescribir la seguridad y el acceso a datos.

### Opción C: AWS

- App Runner o ECS Fargate con CloudFront, RDS PostgreSQL Multi-AZ, S3, Cognito (o mantener Supabase Auth), ElastiCache, SES, CloudWatch.
- Ventajas: más servicios y más personal disponible en el mercado.
- Desventajas: mismas que en Google Cloud, más carga de administración (red, IAM, Terraform o CDK).

### Opción D: Alibaba Cloud

- No recomendada para el mercado colombiano: presencia limitada en Latinoamérica, facturación y soporte orientados a Asia, menos personal con experiencia.

## 4. Estimado de trabajo

Supuesto: un desarrollador senior dedicado, con apoyo de un perfil de operaciones (DevOps) en la migración.

| Trabajo                                                  | Opción A  | Opción B (Google Cloud) | Opción C (AWS)  |
| -------------------------------------------------------- | --------- | ----------------------- | --------------- |
| Multi-vendedor (roles, RLS, pedidos por vendedor, panel) | 2–3 meses | 2–3 meses               | 2–3 meses       |
| Endurecimiento (pruebas, monitoreo, respaldos)           | 1–2 meses | 1–2 meses               | 1–2 meses       |
| Migración de base de datos y esquema                     | —         | 2–3 semanas             | 2–3 semanas     |
| Reescritura de seguridad (RLS fuera de Supabase)         | —         | 2–3 semanas             | 2–3 semanas     |
| Autenticación (migrar usuarios y sesiones)               | —         | 2–3 semanas             | 2–3 semanas     |
| Almacenamiento, imágenes, Redis, correo, logs            | —         | 2 semanas               | 2 semanas       |
| Infraestructura como código y CI/CD                      | 1 semana  | 2 semanas               | 2 semanas       |
| Pruebas de carga, corte y reversión                      | —         | 2 semanas               | 2 semanas       |
| **Trabajo adicional por migración**                      | **0**     | **≈ 3–4 meses**         | **≈ 3–4 meses** |

Esfuerzo total aproximado:

- Opción A: 3–5 meses (multi-vendedor más endurecimiento).
- Opción B o C: 6–9 meses (lo anterior más la migración).

## 5. Costo mensual

| Concepto                    | Opción A (USD/mes)                              | Opciones B y C                                      |
| --------------------------- | ----------------------------------------------- | --------------------------------------------------- |
| Infraestructura y servicios | ≈ 200 sin PITR; ≈ 300 con PITR                  | Pendiente de cotización; tiende a ser igual o mayor |
| Personal de operaciones     | Incluido en el servicio (ver estimado anterior) | Un DevOps adicional o más horas de operación        |
| Comisión de pagos (Wompi)   | 2,65% + $700 COP por transacción, más IVA       | Igual                                               |

Para B y C, cotizar con los mismos supuestos de la estimación anterior en la calculadora oficial de cada proveedor y pedir cotización formal a un partner certificado.

## 6. Riesgos

- Reescribir la seguridad sin pruebas puede exponer datos entre vendedores (N5).
- La migración de usuarios puede requerir restablecer contraseñas.
- Un corte mal planeado puede dejar pedidos pendientes; hay que pausar pagos durante el cambio.
- Sobrecosto de transferencia de datos en AWS o Google Cloud si las imágenes salen sin CDN.

## 7. Recomendación

1. Mantener la opción A durante el desarrollo multi-vendedor y el endurecimiento.
2. Reevaluar la migración cuando se cumpla alguna de estas condiciones:
   - Un cliente exige residencia de datos o certificaciones que Supabase no cubra.
   - El costo mensual supera lo que cuesta operar en la nube propia.
   - Se necesita un SLA superior a 99,9% respaldado por contrato.
3. Si la migración se aprueba, elegir Google Cloud o AWS según la cotización y la experiencia del equipo. Alibaba no se recomienda para este caso.

## 8. Pendientes antes de decidir

- Cotizar B y C con los supuestos de este documento.
- Confirmar con Wompi la comisión de Nequi y la forma de reparto entre vendedores (F4).
- Definir el SLA que se ofrecerá a los vendedores.
- Revisar con un abogado los términos de la plataforma y el tratamiento de datos (N6).
