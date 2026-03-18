# 🏥 Laboratorio: Arquitecturas Híbridas con Health Service Bus (HSB)

## 📌 Introducción

En el ámbito de la salud digital, los sistemas de información hospitalarios necesitan intercambiar datos de pacientes de manera segura, estandarizada y confiable. **FHIR** (Fast Healthcare Interoperability Resources) es el estándar moderno que permite este intercambio, pero en entornos reales no basta con tener servidores FHIR aislados.

Este laboratorio aborda un problema fundamental en arquitecturas de salud: **¿cómo integramos múltiples sistemas de manera ordenada, trazable y segura?**

La solución que implementamos es un **Health Service Bus (HSB)**, una capa de middleware especializada que actúa como intermediario entre los clientes (aplicaciones que generan datos) y los servidores FHIR (donde se almacenan los datos).

---

## 🎯 ¿Para qué sirve este laboratorio?

### Propósito Educativo

Este laboratorio permite comprender y aplicar conceptos fundamentales de integración de sistemas de salud:

- **Arquitecturas de middleware:** Aprender cómo un intermediario puede desacoplar sistemas
- **Estándares FHIR en la práctica:** Crear recursos reales (Patient, Observation, Bundle)
- **Trazabilidad de mensajes:** Implementar mecanismos para rastrear el flujo de datos
- **Validación y transformación:** Procesar mensajes antes de que lleguen a su destino
- **Automatización de procesos:** Crear flujos completos de integración

### Aplicación en el Mundo Real

En un entorno hospitalario real, este patrón arquitectónico se utiliza para:

| Escenario Real | Cómo aplica este laboratorio |
|---|---|
| Un hospital envía órdenes médicas a laboratorios externos | El HSB recibe la orden, la valida y la reenvía al laboratorio correspondiente |
| Una clínica integra resultados de exámenes a su historia clínica | El HSB transforma los formatos y asegura la trazabilidad |
| Múltiples sistemas necesitan auditar los accesos a datos sensibles | El HSB registra cada mensaje que procesa |
| Actualización de sistemas sin interrumpir operaciones | El HSB actúa como puente entre versiones antiguas y nuevas |

---

## 🏗️ Conceptos Clave que se Aprenden

### Health Service Bus (HSB)

Es una capa de integración especializada para el sector salud. A diferencia de un integrador genérico, el HSB entiende FHIR y puede:

- Validar que los mensajes cumplan con el estándar
- Añadir metadata de trazabilidad (quién, cuándo, por dónde pasó)
- Reenviar a los destinos correctos
- Registrar todos los intercambios para auditoría

### Bundle tipo Document

En FHIR, un Bundle tipo "document" agrupa recursos relacionados que forman una unidad clínica coherente. En este laboratorio, agrupamos:

- Un paciente (**Patient**)
- Una observación médica (**Observation**) vinculada a ese paciente

Esto simula, por ejemplo, la ficha de una consulta médica completa.

### Trazabilidad

Cada vez que un mensaje pasa por el HSB, se le añade una etiqueta (`"procesado-por-hsb"`). Esto permite:

- Auditar el flujo de información
- Depurar problemas en integraciones complejas
- Cumplir requisitos regulatorios de salud

---

## 🛠️ Tecnologías Utilizadas en el Laboratorio

| Tecnología | Versión | Rol en el Laboratorio |
|---|---|---|
| Node.js | 18+ | Entorno de ejecución para el HSB y el cliente |
| Express | 4.18+ | Framework para crear el servidor HSB |
| Axios | 1.6+ | Cliente HTTP para comunicación entre servicios |
| HAPI FHIR | latest | Servidor FHIR de referencia (implementación oficial) |
| Docker | 20+ | Contenedorización del servidor FHIR |
| FHIR R4 | — | Estándar de interoperabilidad en salud |
| JSON | — | Formato de intercambio de datos FHIR |
| cURL | — | Herramienta para verificar peticiones HTTP |

---

## 📋 Resumen del Flujo de Trabajo

```
PASO 1                          PASO 2                          PASO 3
┌──────────────┐               ┌──────────────┐               ┌──────────────┐
│  Cliente     │ ──────────▶   │  Health      │ ──────────▶   │  Servidor    │
│(crea recursos│    Bundle      │Service Bus   │    Bundle     │   FHIR       │
│ FHIR)        │   document     │(valida,      │   reenviado   │(almacena     │
└──────────────┘                │ añade tag)   │               │ recursos)    │
                                └──────────────┘               └──────────────┘
                                      │
                                      ▼
                               ┌──────────────┐
                               │  Trazabilidad│
                               │  "procesado- │
                               │  por-hsb"    │
                               └──────────────┘
```

---

## ✅ Al Finalizar el Laboratorio, Habrás Aprendido a:

1. Configurar un servidor FHIR usando Docker
2. Crear un Health Service Bus con Node.js y Express
3. Implementar middleware para capturar y validar peticiones
4. Construir recursos FHIR (Patient, Observation) correctamente formados
5. Empaquetar recursos en un Bundle tipo document
6. Enviar mensajes a través de un intermediario
7. Añadir metadata de trazabilidad a los mensajes
8. Verificar la persistencia de los datos en el servidor FHIR
9. Depurar problemas en arquitecturas distribuidas
10. Documentar todo el proceso para futuras referencias

---

## 📊 Resultados Obtenidos en la Ejecución

### Recursos Creados

| Recurso | ID Asignado | Contenido |
|---|---|---|
| Patient | 1000 | María González, femenino, 1990-03-15 |
| Observation | 1001 | Presión arterial: 118 mmHg |
| Bundle | 1002 | Tipo document con ambos recursos |
| Identifier del Bundle | DOC-1773722217634 | Identificador único para búsqueda |

### Verificaciones Exitosas

- ✅ Servidor FHIR responde en puerto 8080
- ✅ Health Service Bus responde en puerto 3000
- ✅ Patient creado y accesible
- ✅ Observation creada y vinculada al paciente
- ✅ Bundle recibido por el HSB
- ✅ Bundle reenviado al FHIR (código 201)
- ✅ Bundle almacenado con metadata `"procesado-por-hsb"`
- ✅ Total de bundles en servidor: 1

---

## 🔍 Aplicaciones Prácticas de lo Aprendido

| Conocimiento Adquirido | Aplicación Profesional |
|---|---|
| Arquitectura HSB | Integración de sistemas de historia clínica |
| Validación FHIR | Desarrollo de APIs de salud interoperables |
| Trazabilidad | Auditoría de accesos a datos sensibles |
| Middleware | Implementación de capas de seguridad |
| Automatización | Procesamiento de lotes de datos clínicos |

---

## 🎓 Conclusión

Este laboratorio representa un microcosmos de una arquitectura real de integración en salud. Los conceptos aplicados (HSB, bundles FHIR, trazabilidad, middleware) son exactamente los mismos que se utilizan en integraciones hospitalarias a gran escala.

La diferencia entre un sistema de salud funcional y uno problemático radica precisamente en la calidad de su capa de integración. Con este laboratorio, has dado el primer paso para diseñar, implementar y depurar arquitecturas de salud robustas y confiables.
