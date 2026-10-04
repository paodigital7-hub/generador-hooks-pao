# Generador de Hooks · Pao Digital

Lead magnet para creadoras de contenido. Pegás un guión y el objetivo del video, y te devuelve el mejor hook con la estructura de 3 beats del método Pao Digital.

## Stack
- Frontend: HTML + CSS + JS vanilla (sin frameworks)
- Backend: Vercel Serverless Functions (Node.js)
- Modelo: Claude Sonnet (API de Anthropic)

## Setup
1. Deploy en Vercel desde este repo
2. Agregar la variable de entorno `ANTHROPIC_API_KEY` en el dashboard de Vercel
3. Apuntar el dominio desde paodigital.net

## Estructura
- `public/index.html` → la página
- `api/generate-hook.js` → backend que llama a Claude
- `vercel.json` → configuración de Vercel
- `package.json` → dependencias

## Costos
Cada generación de hook cuesta ~$0.01-0.03 USD en API calls.
