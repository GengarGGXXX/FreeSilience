# FreeSilience

Panel de IA local y abierto (MIT). Es la edición libre de **Silience**.

## Qué incluye

- Chat con modelos **en tu PC** (motor llama.cpp propio, descarga de GGUF desde Hugging Face, modelos de Ollama/LM Studio) o **en la nube** con tu clave (OpenAI, Anthropic, Gemini, DeepSeek, OpenRouter).
- Conversaciones guardadas en tu equipo, adjuntos (PDF hasta 300 páginas, DOCX, PPTX, XLSX, texto, imágenes).
- **Notas + RAG**: tras cada respuesta, el modelo apunta en segundo plano los datos del intercambio (como Hermes o Mem0; unos cientos de tokens de tu modelo por turno, sin retrasar la respuesta). Cuando el contexto no cabe, se selecciona lo relevante de notas, conversación y documentos con BM25 + embeddings densos + reordenador (RRF, k = 60), con un presupuesto fijo de 8000 tokens.
- Solo escucha en `127.0.0.1`. Sin telemetría.

## Qué no incluye

FreeSilience **no tiene memoria** entre conversaciones ni aprende de cada modelo. Agentes, proyectos, consola, tablero, tareas programadas, skills, navegador, imagen, voz, OCR, acceso remoto y el motor de memoria son de **Silience Pro**: aparecen en el panel marcados «Pro» y, al pulsarlos, muestran cómo conseguirlos. Ese código no está en este repositorio.

Contacto: [Arturo Hernández en LinkedIn](https://www.linkedin.com/in/arturo-hernandez-55aa21429/)

## Resultados (LongMemEval_S cleaned, mismo modelo: DeepSeek V4 Flash)

| Sistema | Acierto |
|---|---|
| Motor de memoria de Silience Pro | 90,9 % (496 preguntas) |
| RAG moderno (BM25 + Qwen3-Embedding-0.6B + bge-reranker-v2-m3) | 74,8 % (496) · 78 % (39/50 de control) |
| Mastra OM | 80 % (40/50) |
| Mem0 OSS | 72 % (36/50) |

El RAG de FreeSilience es la receta estándar de la fila «RAG moderno» con presupuesto fijo; **esta implementación concreta aún no se ha medido**.

## Uso

Requiere Python 3.11 o superior.

```
pip install -r requirements.txt
python iniciar.py
```

En Windows basta con abrir `FreeSilience.bat`. Los modelos se descargan desde la página **Modelos**.

## Licencia

MIT. Ver `LICENSE`.
