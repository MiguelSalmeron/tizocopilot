<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/tizo-wordmark-blanco.png">
  <img src="public/brand/tizo-wordmark-negro.png" alt="tizo" width="220">
</picture>

# Ops Copilot

**Triage y rescate de órdenes para el equipo de operaciones de tizo en Nicaragua y Guatemala.**

La IA analiza cada incidencia y redacta la respuesta. Una persona decide si se envía.

[**Ver la app en vivo**](https://tizocopilot.vercel.app/) · [Impacto y ROI](https://tizocopilot.vercel.app/roi) · [Cómo funciona](https://tizocopilot.vercel.app/arquitectura)

![React 19](https://img.shields.io/badge/React-19-6A00F4?logo=react&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-6A00F4?logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-6A00F4?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-6A00F4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-solo_lectura-6A00F4?logo=supabase&logoColor=white)
![n8n](https://img.shields.io/badge/n8n-webhooks-6A00F4?logo=n8n&logoColor=white)

</div>

![Bandeja de Triage con el estado del turno, los totales por país y las incidencias por atender](docs/capturas/bandeja.png)

## El problema

Un pago que no pasa, una dirección incompleta o un repartidor sin vuelto pueden terminar en una orden cancelada. Ops Copilot ordena esas incidencias por urgencia, propone qué responder y mide cuánto valor se salvó de verdad.

## Qué hace

**Prioriza**

- Separa lo simple (**Carril rápido**, se aprueba con un clic) de lo delicado (**Escalación**, pide confirmación).
- Avisa cuando varias incidencias recientes son del mismo comercio, o cuando una orden tiene más de una sin cerrar.

**Responde**

- Redacta el mensaje, que se puede editar, y permite una compensación hasta el máximo del protocolo.
- Abre la respuesta en WhatsApp, Telegram o correo, sin servicios pagos.
- Muestra cuánto lleva sin responder cada cliente y deja listo un segundo mensaje.

**Mide**

- Cuenta un monto como protegido solo cuando la orden termina entregada.
- Mantiene NIO y GTQ separados, con equivalente en USD a la tasa del día.
- Exporta la bandeja a Excel, CSV o JSON, o la copia para Google Sheets.

## Recorrido

### Análisis y respuesta en un solo panel

Qué pasó, qué protocolo se aplicó, por qué y qué conviene hacer. Si la IA no responde, reglas fijas toman su lugar y el panel lo indica.

![Detalle de una incidencia en modo oscuro, con el análisis del copiloto y la acción recomendada](docs/capturas/detalle.png)

### Impacto por país

Valor en verificación, confirmado y perdido, junto a la comparación con el proceso manual.

![Vista de Impacto y ROI con los indicadores de Nicaragua y Guatemala](docs/capturas/roi.png)

### También en el teléfono

<table>
  <tr>
    <td width="33%"><img src="docs/capturas/movil-respuesta.png" alt="Respuesta al cliente con accesos a WhatsApp, Telegram y correo"></td>
    <td width="33%"><img src="docs/capturas/movil-seguimiento.png" alt="Incidencias en verificación con el tiempo sin respuesta y el segundo toque"></td>
    <td width="33%"><img src="docs/capturas/movil-simular.png" alt="Menú para simular una incidencia en ocho escenarios"></td>
  </tr>
  <tr>
    <td align="center">Respuesta y canales</td>
    <td align="center">Seguimiento</td>
    <td align="center">Simulador</td>
  </tr>
</table>

## Cómo funciona

```mermaid
flowchart LR
    App["Ops Copilot<br/>React + Vite"]
    N8N["n8n Cloud"]
    IA["Gemini 2.5 Flash"]
    Reglas["Reglas de respaldo"]
    DB[("Supabase")]

    DB -- "solo lectura" --> App
    App -- "analizar, enviar, cerrar" --> N8N
    N8N --> IA
    N8N -. "si la IA falla" .-> Reglas
    N8N -- "escritura" --> DB
```

La app solo lee datos. Todo lo que cambia pasa por n8n.

1. **Entra la incidencia** y n8n la analiza con uno de cuatro protocolos.
2. **Una persona aprueba** la respuesta. El monto queda en verificación.
3. **La orden termina.** Si se entregó, el monto menos la compensación cuenta como protegido. Si se canceló, cuenta como perdido. Si el cliente vuelve a reclamar, regresa a Escalación.

| Protocolo            | Cuándo aplica                                       | Compensación            |
| -------------------- | --------------------------------------------------- | ----------------------- |
| Retraso simple       | Demora corta y la orden ya va en camino             | No permite              |
| Pago o monto alto    | Problema de cobro, monto alto o caso reabierto      | No permite              |
| Rescate crítico      | Retraso largo y un cliente a punto de cancelar      | Hasta el 15 % del monto |
| Incidente en cascada | Varias incidencias del mismo comercio en 30 minutos | No permite              |

## Correr localmente

Necesitás [pnpm](https://pnpm.io/), un proyecto de Supabase y los dos webhooks de n8n.

```bash
git clone https://github.com/MiguelSalmeron/tizocopilot.git
cd tizocopilot
pnpm install
cp .env.example .env.local   # completá las 4 variables
pnpm dev
```

| Variable                        | Para qué                                   |
| ------------------------------- | ------------------------------------------ |
| `VITE_SUPABASE_URL`             | URL del proyecto de Supabase               |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública, con permiso solo de lectura |
| `VITE_N8N_TRIAGE_WEBHOOK`       | Analizar y simular incidencias             |
| `VITE_N8N_RESOLVE_WEBHOOK`      | Enviar respuestas y registrar resultados   |

Antes de subir cambios: `pnpm lint` y `pnpm build`.

<details>
<summary><strong>Contrato de los webhooks</strong></summary>

### Triage

Simular una incidencia:

```json
{
  "simulate_scenario": "retraso_simple",
  "country": "NI",
  "simulate_ai_failure": false
}
```

`country` acepta `NI` o `GT`. `simulate_scenario` acepta `retraso_simple`, `pago_monto_alto`, `rescate_critico`, `cascada`, `direccion_incorrecta`, `repartidor_no_recoge`, `cliente_inalcanzable` o `entrega_parcial`.

Volver a analizar:

```json
{ "incident_id": "...", "force_reanalyze": true }
```

### Resolución

Enviar la respuesta:

```json
{
  "action_type": "dispatch",
  "incident_id": "...",
  "sent_message": "...",
  "compensation_cost": 0,
  "delivery_channel": "whatsapp_simulado"
}
```

Registrar el resultado de la orden:

```json
{
  "action_type": "order_outcome",
  "incident_id": "...",
  "final_order_status": "entregada"
}
```

`final_order_status` acepta `entregada`, `cancelada` o `reabierta`.

Si la incidencia ya fue atendida, la app reconoce un estado 409 o `"already_processed": true`, avisa y recarga la bandeja.

</details>

<details>
<summary><strong>Supuestos de las mediciones</strong></summary>

Minutos que toma cada caso sin el copiloto:

| Categoría                        | Minutos |
| -------------------------------- | ------- |
| Pago, fraude o cobro             | 12      |
| Entrega, retraso o dirección     | 6       |
| Producto dañado, faltante u otro | 9       |

Si no se pueden consultar las tasas del día, se usan 36.62 NIO y 7.72 GTQ por dólar.

</details>

## Seguridad y alcance

- El navegador usa solo la clave pública de Supabase, limitada a lectura. Los permisos de escritura viven en n8n.
- "Aprobar y enviar" registra un envío simulado. WhatsApp, Telegram y correo abren el mensaje para que lo mande la persona.
- Los clientes, teléfonos y órdenes son ficticios.
- Es una demo y no tiene inicio de sesión.

## Créditos

Hecho por **Miguel Salmerón** para el challenge **tizo: AI First (Operaciones)**.

Parte de la plantilla [shadcn-admin](https://github.com/satnaing/shadcn-admin), de Sat Naing. Código bajo licencia [MIT](LICENSE). El nombre y el logo de tizo pertenecen a tizo.
