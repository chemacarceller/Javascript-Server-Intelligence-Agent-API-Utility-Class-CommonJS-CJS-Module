# Javascript-Server-Intelligence-Agent-API-Utility-Class-CommonJS-CJS-Module

# `ApiIAgentController` — Backend Proxy Controller for AI Agents

`ApiIAgentController` is a Node.js controller (compatible with Express/Fastify) acting as a **secure gateway (Reverse Proxy / BFF)** between the frontend client (`IAgent`) and the internal Artificial Intelligence microservice.

Its primary responsibilities are concealing internal infrastructure details (private IP and port of the AI service), normalizing HTTP responses, managing deferred session termination (*Grace Period*) via in-memory timers, and standardizing error handling.

---

## 📋 Table of Contents
- [Key Features](#-key-features)
- [Configuration & Environment Variables](#-configuration--environment-variables)
- [Deferred Closure Architecture (Grace Period)](#-deferred-closure-architecture-grace-period)
- [Endpoints / Methods Reference](#-endpoints--methods-reference)
  - [`initAgent(req, res)`](#initagentreq-res)
  - [`createCustomModel(req, res)`](#createcustommodelreq-res)
  - [`fixModelSystem(req, res)`](#fixmodelsystemreq-res)
  - [`sendMessage(req, res)`](#sendmessagereq-res)
  - [`expiredSessionConsult(req, res)`](#expiredsessionconsultreq-res)
  - [`closureNotify(req, res)`](#closurenotifyreq-res)
  - [`closureCancel(req, res)`](#closurecancelreq-res)
  - [`#isJsonValid(str)` (Private)](#isjsonvalidstr-private)
- [Error Standardization](#-error-standardization)
- [Sequence Diagram (Closure & Cancellation)](#-sequence-diagram-closure--cancellation)
- [Express Integration Example](#-express-integration-example)

---

## ✨ Key Features
* **Network Isolation:** Routes requests from a public API to `http://{HOST_IAGENT}:{PORT_IAGENT}/api` without exposing internal addresses to the browser.
* **Deferred Closure Management (`Map` + `setTimeout`):** Prevents rapid page reloads (`F5`) from prematurely destroying active AI sessions by enforcing a **10-second grace period** prior to permanent deletion.
* **Empty Response Resilience:** Safely handles `204 No Content` responses without throwing JSON parsing exceptions.
* **Smart Error Extraction:** Inspects `error.cause` and validates nested JSON strings (`#isJsonValid`) to propagate meaningful error payloads back to the client.

---

## ⚙️ Configuration & Environment Variables

The controller relies on the following environment variables and internal constants:

| Variable / Constant | Default Value | Description |
| :--- | :--- | :--- |
| `process.env.HOST_IAGENT` | `'127.0.0.1'` | Private IP address or hostname where the AI service listens. |
| `process.env.PORT_IAGENT` | `'4500'` | Private port of the AI service. |
| `PRIVATE_AGENT_URL` | `http://127.0.0` | Dynamically constructed base URL for internal requests. |
| `GRACE_PERIOD_MS` | `10000` (10 sec) | Wait duration before executing permanent session deletion. |
| `pendingClosures` | `new Map()` | In-memory store mapping `sessionId -> TimeoutID`. |

---

## ⏳ Deferred Closure Architecture (Grace Period)

When a user closes or refreshes a browser tab (`beforeunload` / `pagehide`), the frontend notifies `/closure-notify`. Instead of immediately terminating the session:
1. The server schedules a **10-second timer** (`GRACE_PERIOD_MS`) in `pendingClosures` and immediately responds with `204 No Content`.
2. If the user merely refreshed the page, the frontend dispatches a request to `/closure-cancel` upon reload.
3. The controller aborts the active `setTimeout` (`clearTimeout`), preserving the session and its in-memory context.
4. If 10 seconds elapse without cancellation, the server notifies the private AI service to permanently delete the session.

---

## 📖 Endpoints / Methods Reference

### `initAgent(req, res)`
Initializes a new session on the AI service.

* **Internal Target Route:** `POST ${PRIVATE_AGENT_URL}/init-agent`
* **Incoming Body (`req.body`):**
  * `mode` (`string`, optional): Operation mode. Defaults to `'NormalDB'`.
  * `appName` (`string`, optional): Client application identifier. Defaults to `'NotDefinedApp'`.
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Intelligence Agent sucessfully initialized",
    "sessionId": "session-uuid",
    "status": 200
  }
  ```

---

### `createCustomModel(req, res)`
Creates or registers a custom model bound to an existing session.

* **Internal Target Route:** `POST ${PRIVATE_AGENT_URL}/create-custom-model`
* **Incoming Body (`req.body`):** `{ sessionId, modelName, from, system, parameters }`
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Model created successfully",
    "status": 200
  }
  ```

---

### `fixModelSystem(req, res)`
Updates the *System Prompt* and configuration parameters of an ongoing model.

* **Internal Target Route:** `POST ${PRIVATE_AGENT_URL}/fix-model-system`
* **Incoming Body (`req.body`):** `{ sessionId, system, parameters }`
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Model fixed successfully",
    "status": 200
  }
  ```

---

### `sendMessage(req, res)`
Forwards a user message to the AI engine and returns the generated response.

* **Internal Target Route:** `POST ${PRIVATE_AGENT_URL}/send-message`
* **Incoming Body (`req.body`):** `{ sessionId, message, type, promptWrapper, model }`
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Message sent successfully",
    "answer": "Model generated response...",
    "status": 200
  }
  ```

---

### `expiredSessionConsult(req, res)`
Checks whether a session is still active or has expired on the AI service.

* **Internal Target Route:** `POST ${PRIVATE_AGENT_URL}/expired-session-consult`
* **Incoming Body (`req.body`):** `{ sessionId }`
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "msg": "Session active",
    "status": 200
  }
  ```

---

### `closureNotify(req, res)`
Schedules the deferred closure of a list of active sessions after the grace period (`10s`).

* **Internal Target Route (deferred):** `POST ${PRIVATE_AGENT_URL}/closure-notify`
* **Incoming Body (`req.body`):** `{ activeSessionIds: ["id-1", "id-2"] }`
* **Behavior:**
  * Resets any existing timer for a given `sessionId`.
  * Responds **immediately** to the browser with `204 No Content` without blocking on the timer.
  * Once the timer expires, forwards the closure request to the private service and removes the entry from `pendingClosures`.

---

### `closureCancel(req, res)`
Cancels pending closure timers for a list of sessions (typically following a page reload).

* **Incoming Body (`req.body`):** `{ activeSessionIds: ["id-1", "id-2"] }`
* **Success Response (`200 OK`):**
  ```json
  {
    "cancelledIds": ["id-1"]
  }
  ```

---

### `#isJsonValid(str)` *(Private)*
Internal helper method verifying whether a string represents a valid JSON object (`typeof result === 'object' && result !== null`). Used inside `catch` blocks to unpack structured error payloads returned by the AI microservice.

---

## 🚨 Error Standardization

Upon any network failure (rejected `fetch`) or non-2xx HTTP response (`!response.ok`), all methods return an HTTP `500` status code with the following unified contract:

```json
{
  "success": false,
  "error": "Descriptive error message from the controller or AI service",
  "details": "Technical detail or parsed JSON trace"
}
```

---

## 🔄 Sequence Diagram (Closure & Cancellation)

```mermaid
sequenceDiagram
    autonumber
    actor Browser as Browser (Client)
    participant Ctrl as ApiIAgentController
    participant Map as pendingClosures (Map)
    participant AI as Private AI Service

    Note over Browser, AI: Case A: User permanently closes the tab
    Browser->>Ctrl: POST /closure-notify { activeSessionIds: ["s1"] }
    Ctrl->>Map: set("s1", timeoutId [10s])
    Ctrl-->>Browser: 204 No Content (Immediate response)
    Note over Ctrl, Map: 10 seconds elapse without cancellation...
    Map-->>Ctrl: Executes setTimeout callback
    Ctrl->>AI: POST /closure-notify { activeSessionIds: ["s1"] }
    AI-->>Ctrl: 200 / 204 OK
    Ctrl->>Map: delete("s1")

    Note over Browser, AI: Case B: User reloads page (F5) within 10s
    Browser->>Ctrl: POST /closure-notify { activeSessionIds: ["s2"] }
    Ctrl->>Map: set("s2", timeoutId [10s])
    Ctrl-->>Browser: 204 No Content
    Browser->>Ctrl: POST /closure-cancel { activeSessionIds: ["s2"] }
    Ctrl->>Map: clearTimeout(timeoutId) & delete("s2")
    Ctrl-->>Browser: 200 OK { cancelledIds: ["s2"] }
```

---

## 🚀 Express Integration Example

```javascript
const express = require('express');
const ApiIAgentController = require('./controllers/ApiIAgentController');

const router = express.Router();
const agentController = new ApiIAgentController();

router.post('/init-agent', (req, res) => agentController.initAgent(req, res));
router.post('/create-custom-model', (req, res) => agentController.createCustomModel(req, res));
router.post('/fix-model-system', (req, res) => agentController.fixModelSystem(req, res));
router.post('/send-message', (req, res) => agentController.sendMessage(req, res));
router.post('/expired-session-consult', (req, res) => agentController.expiredSessionConsult(req, res));
router.post('/closure-notify', (req, res) => agentController.closureNotify(req, res));
router.post('/closure-cancel', (req, res) => agentController.closureCancel(req, res));

module.exports = router;
```



==============================================================================================================



# `ApiIAgentController` — Controlador Proxy Backend para Agentes de IA

`ApiIAgentController` es un controlador de Node.js (compatible con Express/Fastify) que actúa como **puerta de enlace segura (Reverse Proxy / BFF)** entre el cliente frontend (`IAgent`) y el microservicio interno de Inteligencia Artificial.

Su función es ocultar la infraestructura interna (IP y puerto privado del servicio de IA), normalizar las respuestas HTTP, gestionar el ciclo de cierre diferido (*Grace Period*) de sesiones mediante temporizadores en memoria y estandarizar la captura de errores.

---

## 📋 Tabla de Contenidos
- [Características Principales](#-características-principales)
- [Configuración y Variables de Entorno](#-configuración-y-variables-de-entorno)
- [Arquitectura de Cierre Diferido (Grace Period)](#-arquitectura-de-cierre-diferido-grace-period)
- [Referencia de Endpoints / Métodos](#-referencia-de-endpoints--métodos)
  - [`initAgent(req, res)`](#initagentreq-res)
  - [`createCustomModel(req, res)`](#createcustommodelreq-res)
  - [`fixModelSystem(req, res)`](#fixmodelsystemreq-res)
  - [`sendMessage(req, res)`](#sendmessagereq-res)
  - [`expiredSessionConsult(req, res)`](#expiredsessionconsultreq-res)
  - [`closureNotify(req, res)`](#closurenotifyreq-res)
  - [`closureCancel(req, res)`](#closurecancelreq-res)
  - [`#isJsonValid(str)` (Privado)](#isjsonvalidstr-privado)
- [Estandarización de Errores](#-estandarización-de-errores)
- [Diagrama de Secuencia (Cierre y Cancelación)](#-diagrama-de-secuencia-cierre-y-cancelación)
- [Ejemplo de Integración en Express](#-ejemplo-de-integración-en-express)

---

## ✨ Características Principales
* **Aislamiento de Red:** Enruta peticiones desde una API pública hacia `http://{HOST_IAGENT}:{PORT_IAGENT}/api` sin exponer direcciones internas al navegador.
* **Gestión de Cierre Diferido (`Map` + `setTimeout`):** Evita que recargas rápidas de página (`F5`) destruyan prematuramente la sesión en el motor de IA otorgando un periodo de gracia de **10 segundos** antes del borrado definitivo.
* **Resiliencia en Respuestas Vacías:** Maneja respuestas `204 No Content` de forma segura sin provocar excepciones al parsear JSON.
* **Extracción Inteligente de Errores:** Inspecciona `error.cause` y valida cadenas JSON anidadas (`#isJsonValid`) para propagar mensajes de error legibles hacia el cliente.

---

## ⚙️ Configuración y Variables de Entorno

El controlador utiliza las siguientes variables de entorno y constantes internas:

| Variable / Constante | Valor por Defecto | Descripción |
| :--- | :--- | :--- |
| `process.env.HOST_IAGENT` | `'127.0.0.1'` | Dirección IP o *hostname* privado donde escucha el servicio de IA. |
| `process.env.PORT_IAGENT` | `'4500'` | Puerto privado del servicio de IA. |
| `PRIVATE_AGENT_URL` | `http://127.0.0` | URL base construida dinámicamente para las peticiones internas. |
| `GRACE_PERIOD_MS` | `10000` (10 seg) | Tiempo de espera antes de ejecutar el cierre definitivo de una sesión. |
| `pendingClosures` | `new Map()` | Almacén en memoria que mapea `sessionId -> TimeoutID`. |

---

## ⏳ Arquitectura de Cierre Diferido (Grace Period)

Cuando un usuario cierra o recarga una pestaña en el navegador (`beforeunload` / `pagehide`), el frontend notifica a `/closure-notify`. En lugar de destruir la sesión inmediatamente:
1. El servidor programa un temporizador de **10 segundos** (`GRACE_PERIOD_MS`) en `pendingClosures` y responde inmediatamente con `204 No Content`.
2. Si el usuario solo estaba recargando la página, el frontend envía una petición a `/closure-cancel` al volver a cargar.
3. El controlador cancela el `setTimeout` activo (`clearTimeout`), salvando la sesión y su contexto en memoria.
4. Si transcurren los 10 segundos sin cancelación, el servidor notifica al servicio privado de IA para eliminar la sesión permanentemente.

---

## 📖 Referencia de Endpoints / Métodos

### `initAgent(req, res)`
Inicializa una nueva sesión en el servicio de IA.

* **Ruta interna destino:** `POST ${PRIVATE_AGENT_URL}/init-agent`
* **Body recibido (`req.body`):**
  * `mode` (`string`, opcional): Modo de operación. Por defecto `'NormalDB'`.
  * `appName` (`string`, opcional): Identificador de la aplicación cliente. Por defecto `'NotDefinedApp'`.
* **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Intelligence Agent sucessfully initialized",
    "sessionId": "uuid-de-sesion",
    "status": 200
  }
  ```

---

### `createCustomModel(req, res)`
Crea o registra un modelo personalizado vinculado a una sesión existente.

* **Ruta interna destino:** `POST ${PRIVATE_AGENT_URL}/create-custom-model`
* **Body recibido (`req.body`):** `{ sessionId, modelName, from, system, parameters }`
* **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Model created successfully",
    "status": 200
  }
  ```

---

### `fixModelSystem(req, res)`
Actualiza el *System Prompt* y los parámetros de configuración de un modelo en curso.

* **Ruta interna destino:** `POST ${PRIVATE_AGENT_URL}/fix-model-system`
* **Body recibido (`req.body`):** `{ sessionId, system, parameters }`
* **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Model fixed successfully",
    "status": 200
  }
  ```

---

### `sendMessage(req, res)`
Reenvía un mensaje del usuario al motor de IA y devuelve la respuesta generada.

* **Ruta interna destino:** `POST ${PRIVATE_AGENT_URL}/send-message`
* **Body recibido (`req.body`):** `{ sessionId, message, type, promptWrapper, model }`
* **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Message sent successfully",
    "answer": "Respuesta generada por el modelo...",
    "status": 200
  }
  ```

---

### `expiredSessionConsult(req, res)`
Consulta si una sesión sigue activa o ha expirado en el servicio de IA.

* **Ruta interna destino:** `POST ${PRIVATE_AGENT_URL}/expired-session-consult`
* **Body recibido (`req.body`):** `{ sessionId }`
* **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "success": true,
    "msg": "Session active",
    "status": 200
  }
  ```

---

### `closureNotify(req, res)`
Programa el cierre diferido de una lista de sesiones activas tras el periodo de gracia (`10s`).

* **Ruta interna destino (diferida):** `POST ${PRIVATE_AGENT_URL}/closure-notify`
* **Body recibido (`req.body`):** `{ activeSessionIds: ["id-1", "id-2"] }`
* **Comportamiento:**
  * Reinicia el temporizador si ya existía uno para ese `sessionId`.
  * Responde **inmediatamente** al navegador con `204 No Content` sin esperar a que finalice el temporizador.
  * Al cumplirse el tiempo, envía el cierre al servicio privado y limpia la entrada de `pendingClosures`.

---

### `closureCancel(req, res)`
Cancela los temporizadores de cierre pendientes para una lista de sesiones (típicamente tras una recarga de página).

* **Body recibido (`req.body`):** `{ activeSessionIds: ["id-1", "id-2"] }`
* **Respuesta Exitosa (`200 OK`):**
  ```json
  {
    "cancelledIds": ["id-1"]
  }
  ```

---

### `#isJsonValid(str)` *(Privado)*
Método auxiliar interno que verifica si una cadena de texto representa un objeto JSON válido (`typeof result === 'object' && result !== null`). Se utiliza en los bloques `catch` para desempaquetar errores estructurados provenientes del microservicio de IA.

---

## 🚨 Estandarización de Errores

Ante cualquier fallo de red (`fetch` rechazado) o respuesta HTTP fuera del rango 200 (`!response.ok`), todos los métodos devuelven un código HTTP `500` con el siguiente contrato unificado:

```json
{
  "success": false,
  "error": "Mensaje descriptivo del módulo o del servicio de IA",
  "details": "Detalle técnico o traza JSON parseada"
}
```

---

## 🔄 Diagrama de Secuencia (Cierre y Cancelación)

```mermaid
sequenceDiagram
    autonumber
    actor Browser as Navegador (Cliente)
    participant Ctrl as ApiIAgentController
    participant Map as pendingClosures (Map)
    participant AI as Servicio IA Privado

    Note over Browser, AI: Caso A: Usuario cierra la pestaña definitivamente
    Browser->>Ctrl: POST /closure-notify { activeSessionIds: ["s1"] }
    Ctrl->>Map: set("s1", timeoutId [10s])
    Ctrl-->>Browser: 204 No Content (Respuesta inmediata)
    Note over Ctrl, Map: Transcurren 10 segundos sin cancelación...
    Map-->>Ctrl: Ejecuta callback de setTimeout
    Ctrl->>AI: POST /closure-notify { activeSessionIds: ["s1"] }
    AI-->>Ctrl: 200 / 204 OK
    Ctrl->>Map: delete("s1")

    Note over Browser, AI: Caso B: Usuario recarga la página (F5) antes de 10s
    Browser->>Ctrl: POST /closure-notify { activeSessionIds: ["s2"] }
    Ctrl->>Map: set("s2", timeoutId [10s])
    Ctrl-->>Browser: 204 No Content
    Browser->>Ctrl: POST /closure-cancel { activeSessionIds: ["s2"] }
    Ctrl->>Map: clearTimeout(timeoutId) & delete("s2")
    Ctrl-->>Browser: 200 OK { cancelledIds: ["s2"] }
```

---

## 🚀 Ejemplo de Integración en Express

```javascript
const express = require('express');
const ApiIAgentController = require('./controllers/ApiIAgentController');

const router = express.Router();
const agentController = new ApiIAgentController();

router.post('/init-agent', (req, res) => agentController.initAgent(req, res));
router.post('/create-custom-model', (req, res) => agentController.createCustomModel(req, res));
router.post('/fix-model-system', (req, res) => agentController.fixModelSystem(req, res));
router.post('/send-message', (req, res) => agentController.sendMessage(req, res));
router.post('/expired-session-consult', (req, res) => agentController.expiredSessionConsult(req, res));
router.post('/closure-notify', (req, res) => agentController.closureNotify(req, res));
router.post('/closure-cancel', (req, res) => agentController.closureCancel(req, res));

module.exports = router;
```
