# MotoFleet MVP — Guía de Prueba Manual

## Pre-requisitos

```bash
cd bio-core-motofleet
npm install        # si no lo has hecho
cp .env.example .env  # crear archivo de configuración local
```

## 1. Arrancar el Backend

```bash
npx tsx src/index.ts
```

Deberías ver:

```
INFO: Database connection opened
INFO: Migration executed (001_initial.sql)
INFO: MotoFleet MVP server running on port 3000
INFO: Tarea registrada (expire-contracts)
INFO: Tarea registrada (process-notifications)
```

## 2. Pruebas de API (Backend)

Abre otra terminal. Usa `node -e` o cualquier cliente HTTP (Postman, Insomnia, curl).

### 2.1 Registro de Usuario

```bash
node -e "
fetch('http://localhost:3000/api/users/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'German Arbelaez',
    phone: '3001234567',
    email: 'german@test.com',
    address: 'Calle 10 #20-30 Medellin',
    password: 'Test1234'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 201, respuesta con id, name, phone, email, address, status='active' (sin password_hash).

### 2.2 Registro Duplicado (debe fallar)

```bash
node -e "
fetch('http://localhost:3000/api/users/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Otro User',
    phone: '3001234567',
    email: 'otro@test.com',
    address: 'Calle 20',
    password: 'Test1234'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 409, `{ code: 'CONFLICT', message: 'Phone is already in use' }`

### 2.3 Login

```bash
node -e "
fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'german@test.com',
    password: 'Test1234'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 200, `{ token: 'eyJ...', role: 'user' }`

Guarda el token para las siguientes pruebas:

```bash
set TOKEN=<pega_el_token_aqui>
```

### 2.4 Login con Credenciales Inválidas

```bash
node -e "
fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'noexiste@test.com',
    password: 'wrong'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 401, mensaje genérico (no revela si email o password es incorrecto).

### 2.5 Registro de Motociclista

```bash
node -e "
fetch('http://localhost:3000/api/riders/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Carlos Rider',
    phone: '3109876543',
    email: 'carlos@rider.com',
    address: 'Carrera 50 #30-10',
    password: 'Rider1234',
    licenseNumber: 'LIC-12345',
    licenseExpiry: '2027-12-31',
    insuranceNumber: 'SEG-99999',
    insuranceExpiry: '2027-06-30',
    deposit: 500000,
    emergencyContactName: 'Maria Rider',
    emergencyContactPhone: '3201112233'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 201, rider creado con status='active', available=false.

### 2.6 Crear Admin (seed manual en DB)

El admin no tiene endpoint de registro público. Crea uno directamente en la DB:

```bash
node -e "
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const { v4: uuid } = require('uuid');

async function seed() {
  const db = new Database('./data/motofleet.db');
  const hash = await bcrypt.hash('Admin1234', 10);
  db.prepare('INSERT INTO admins (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)').run(
    uuid(), 'Admin MotoFleet', 'admin@motofleet.com', hash, 'superadmin', 'active'
  );
  console.log('Admin created');
  db.close();
}
seed();
"
```

### 2.7 Login como Admin

```bash
node -e "
fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@motofleet.com',
    password: 'Admin1234'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** `{ token: '...', role: 'admin' }`. Guarda este token como ADMIN_TOKEN.

### 2.8 Registrar Motocicleta (Admin)

```bash
node -e "
const TOKEN = '<ADMIN_TOKEN>';
fetch('http://localhost:3000/api/motorcycles', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
  body: JSON.stringify({
    plate: 'ABC123',
    brand: 'Yamaha',
    model: 'FZ25',
    year: 2024,
    color: 'Negro',
    displacement: 250,
    soatExpiry: '2027-03-15',
    techInspectionExpiry: '2027-06-20'
  })
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 201, moto creada con status='available'.

### 2.9 Listar Motocicletas (Admin)

```bash
node -e "
const TOKEN = '<ADMIN_TOKEN>';
fetch('http://localhost:3000/api/motorcycles', {
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

### 2.10 Crear o editar una regla de Viaje (Admin)

La categoría persistida es `trip` y se muestra como **Viaje**. Usa los mismos campos de tarifa que las categorías existentes.

```bash
node -e "
const TOKEN = '<ADMIN_TOKEN>';
fetch('http://localhost:3000/api/pricing-rules', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN }, body: JSON.stringify({ errand_type: 'trip', base_rate: 5000, rate_per_km: 1500, inside_bello_flat_fare_cop: 10000, outside_minimum_fare_cop: 12000, commission_percentage: 15 }) }).then(r => r.json()).then(console.log)
"
```

Edita los valores con `PATCH /api/pricing-rules/<RULE_ID>`. La creación responde `201` y la edición `200`.

### 2.11 Crear un viaje (User)

Solicita primero `POST /api/errands/quote` con `type: 'trip'`, conserva `quoteId` como `quote_id` y crea la solicitud con `passenger_phone`.

```json
{
  "type": "trip",
  "description": "Transporte de pasajero",
  "origin_address": "Centro Comercial Santafe",
  "origin_lat": 6.2518,
  "origin_lng": -75.5636,
  "destination_address": "Parque Lleras",
  "destination_lat": 6.2088,
  "destination_lng": -75.5672,
  "payment_method": "cash",
  "quote_id": "<QUOTE_ID>",
  "passenger_phone": "3001234567"
}
```

La respuesta esperada es `201`, con `type: 'trip'`, el teléfono persistido y la tarifa calculada por la regla `trip`. Un viaje sin teléfono, vacío o con caracteres no numéricos responde `400` con `VALIDATION_ERROR`. El frontend muestra este campo solo para **Viaje**.

#### Registro de verificación de VIAJE

- Evidencia manual recibida: `npm test` pasó con 11 archivos y 56 tests en 3.79 s.
- Evidencia manual recibida: `npm run verify:migration:14.7` devolvió `{ "ok": true, "migration": "14.7", "idempotent": true }`.
- Verificación ejecutada en SQLite con `foreign_keys=ON`: la migración 011 conservó una entrega existente, mantuvo una notificación pendiente, dejó `passenger_phone` en `NULL` y dejó la referencia de `notification_queue` apuntando a `errands`; `PRAGMA foreign_key_check` no reportó errores.
- Smoke test de esquemas: regla `trip` y viaje con teléfono `3001234567` fueron aceptados; viaje sin teléfono y con `abc` fueron rechazados; entrega sin `passenger_phone` fue aceptada.
- `npm run build` del backend pasó y `git diff --check` no reportó errores.
- No fue posible ejecutar POST/PATCH reales de una regla `trip`, cotización/creación HTTP, asignación a rider ni la prueba UI porque este entorno no tenía un backend iniciado, usuarios/tokens de prueba ni `MAPBOX_SECRET_TOKEN`. Esos pasos quedan documentados para ejecución manual sin registrar secretos.
- El typecheck y build del frontend quedaron bloqueados antes de compilar por la configuración preexistente `frontend/tsconfig.json:20`, que contiene `ignoreDeprecations: "6.0"`, valor inválido para el TypeScript instalado. Como comprobación alternativa, `npx tsc -p tsconfig.json --ignoreDeprecations 5.0 && npx tsc -p tsconfig.sw.json --ignoreDeprecations 5.0` pasó.

### 2.12 Confirmar entrega existente (User)

Crea una solicitud con `type: 'object_transport'` y omite `passenger_phone`; debe continuar respondiendo `201`. Las entregas no requieren ni muestran el teléfono del pasajero.

### 2.13 Ver Mandados Disponibles (Rider)

```bash
node -e "
const TOKEN = '<RIDER_TOKEN>';
fetch('http://localhost:3000/api/errands/available', {
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

### 2.14 Aceptar Mandado (Rider)

```bash
node -e "
const TOKEN = '<RIDER_TOKEN>';
const ERRAND_ID = '<ID_DEL_MANDADO>';
fetch('http://localhost:3000/api/errands/' + ERRAND_ID + '/accept', {
  method: 'PATCH',
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

### 2.15 Flujo Completo del Mandado (Rider)

```bash
# Marcar recogido
node -e "
const TOKEN = '<RIDER_TOKEN>';
const ERRAND_ID = '<ID>';
fetch('http://localhost:3000/api/errands/' + ERRAND_ID + '/pickup', {
  method: 'PATCH',
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"

# Marcar entregado
node -e "
const TOKEN = '<RIDER_TOKEN>';
const ERRAND_ID = '<ID>';
fetch('http://localhost:3000/api/errands/' + ERRAND_ID + '/deliver', {
  method: 'PATCH',
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

### 2.16 Acceso Denegado (User intenta acceder a admin)

```bash
node -e "
const TOKEN = '<USER_TOKEN>';
fetch('http://localhost:3000/api/motorcycles', {
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

**Esperado:** Status 403, `{ code: 'FORBIDDEN', message: 'Access denied' }`

### 2.17 Métricas Admin

```bash
node -e "
const TOKEN = '<ADMIN_TOKEN>';
fetch('http://localhost:3000/api/admin/metrics', {
  headers: { 'Authorization': 'Bearer ' + TOKEN }
}).then(r => r.json()).then(d => console.log(JSON.stringify(d, null, 2)))
"
```

---

## 3. Pruebas Frontend

### 3.1 Instalar dependencias

```bash
cd frontend
npm install
```

### 3.2 Arrancar dev server

```bash
npm run dev
```

Deberías ver: `VITE v5.x.x ready in XXms → Local: http://localhost:5173/`

### 3.3 Verificar en browser

Abre http://localhost:5173 — deberías ver:

- Header "MotoFleet"
- Texto "MotoFleet MVP" y "Motorcycle fleet rental & errand marketplace"
- El proxy de Vite redirige `/api/*` al backend en localhost:3000

---

## 4. Verificar Tests

```bash
# Property tests (37 tests)
npx vitest --run tests/properties/

# TypeScript check
npx tsc --noEmit

# Build
npx tsc
```

---

## 5. Troubleshooting

| Problema                  | Solución                                                                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `EADDRINUSE :3000`        | Matar proceso previo: `npx kill-port 3000` o `taskkill /F /PID <pid>`                                                       |
| bcrypt tarda mucho        | Normal la primera vez (~1-2s). Si se cuelga indefinidamente, verificar que `better-sqlite3` y `bcrypt` compilaron nativo OK |
| `Cannot find module`      | Verificar que `npm install` completó sin errores                                                                            |
| DB locked                 | Cerrar conexiones previas, borrar `data/motofleet.db` y reiniciar                                                           |
| Frontend no conecta a API | Verificar que backend está corriendo en :3000 antes de iniciar frontend                                                     |

---

## 6. Resetear DB (limpiar datos)

```bash
del data\motofleet.db
npx tsx src/index.ts    # se recrea automáticamente con las migraciones
```
