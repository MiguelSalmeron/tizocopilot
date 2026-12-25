# Infraestructura

Acá están el esquema de Supabase y los dos flujos de n8n de tizo Ops Copilot, sin credenciales, para poder revisar cómo está armado o volver a montarlo.

## Esquema de Supabase

`supabase-schema-rls.sql` crea las 3 tablas (`orders`, `incidents` y `agent_actions`), las 4 vistas (`incident_context`, `cascade_alerts`, `roi_verified_summary` y `roi_summary`) con `security_invoker = true`, y las políticas RLS de solo lectura (`SELECT`) para `anon`. No trae datos: los de la demo son ficticios y se cargan aparte.

## Flujos de n8n

`n8n-tizo-triage.json` recibe la incidencia, la analiza con Gemini 2.5 Flash y guarda el resultado. `n8n-tizo-resolve.json` registra el envío y el resultado de la orden, con la guardia contra doble envío.

Los dos son los flujos publicados y se importan directo en n8n. Las credenciales quedaron reemplazadas por el marcador `<CONFIGURAR_CREDENCIAL_EN_N8N>`, así que después de importar solo hay que asociar en tu instancia la credencial de Supabase en los nodos que la usan y la de Gemini en el nodo de IA.
