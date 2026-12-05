import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDatabase, runMigrations } from "../infrastructure/database.js";
import { hashPassword, isValidPassword } from "../atoms/password.js";

const CONFIRMATION = "motofleet-dev-v1";
const password = process.env.DEV_SEED_PASSWORD;

if (process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID) {
  throw new Error("Development seed cannot run in Railway");
}
if (process.env.DEV_SEED_CONFIRM !== CONFIRMATION) {
  throw new Error(
    `Refusing to seed: set DEV_SEED_CONFIRM=${CONFIRMATION} explicitly`,
  );
}
if (!password || !isValidPassword(password)) {
  throw new Error(
    "DEV_SEED_PASSWORD must be 8-72 characters with upper, lower and digit",
  );
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH ?? path.resolve("data/motofleet.db");
const resolvedDbPath = path.resolve(dbPath);
const localDataDirectory = `${path.resolve("data")}${path.sep}`;

if (!resolvedDbPath.startsWith(localDataDirectory)) {
  throw new Error("Development seed only permits a database inside ./data");
}

const db = createDatabase(resolvedDbPath);
const migrationsDir = path.resolve(__dirname, "../migrations");
const outcomes: Record<string, "created" | "skipped"> = {};

function record(label: string, changes: number): void {
  outcomes[label] = changes === 1 ? "created" : "skipped";
}

try {
  runMigrations(db, migrationsDir);
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString().replace("T", " ").substring(0, 19);

  const seed = db.transaction(() => {
    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users
        (id, name, phone, email, address, password_hash, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `);
    record(
      "user:lucia",
      insertUser.run(
        "dev-user-lucia-v1",
        "Lucía Gómez",
        "3001000001",
        "lucia.dev@motofleet.invalid",
        "Calle 72 #10-20, Bogotá",
        passwordHash,
        now,
        now,
      ).changes,
    );
    record(
      "user:carlos",
      insertUser.run(
        "dev-user-carlos-v1",
        "Carlos Martínez",
        "3001000002",
        "carlos.dev@motofleet.invalid",
        "Carrera 15 #93-60, Bogotá",
        passwordHash,
        now,
        now,
      ).changes,
    );

    const insertRider = db.prepare(`
      INSERT OR IGNORE INTO riders (
        id, name, phone, email, address, password_hash, document_type,
        document_number, license_number, license_expiry, insurance_number,
        insurance_expiry, bond_amount, emergency_contact_name,
        emergency_contact_phone, status, available, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'CC', ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)
    `);
    record(
      "rider:ana",
      insertRider.run(
        "dev-rider-ana-v1",
        "Ana Rodríguez",
        "3002000001",
        "ana.rider@motofleet.invalid",
        "Calle 80 #20-10, Bogotá",
        passwordHash,
        "DEV-RIDER-ANA-001",
        "LIC-ANA-001",
        "2028-12-31",
        "SOAT-ANA-001",
        "2028-12-31",
        500_000,
        "María Rodríguez",
        "3002000101",
        1,
        now,
        now,
      ).changes,
    );
    record(
      "rider:mateo",
      insertRider.run(
        "dev-rider-mateo-v1",
        "Mateo Torres",
        "3002000002",
        "mateo.rider@motofleet.invalid",
        "Avenida Boyacá #63-40, Bogotá",
        passwordHash,
        "DEV-RIDER-MATEO-001",
        "LIC-MATEO-001",
        "2028-12-31",
        "SOAT-MATEO-001",
        "2028-12-31",
        500_000,
        "Laura Torres",
        "3002000102",
        0,
        now,
        now,
      ).changes,
    );

    const insertAdmin = db.prepare(`
      INSERT OR IGNORE INTO admins
        (id, name, email, password_hash, role, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'active', ?)
    `);
    record(
      "admin:operator",
      insertAdmin.run(
        "dev-admin-operator-v1",
        "Operador Demo",
        "operator.dev@motofleet.invalid",
        passwordHash,
        "operator",
        now,
      ).changes,
    );
    record(
      "admin:superadmin",
      insertAdmin.run(
        "dev-admin-superadmin-v1",
        "Administrador Demo",
        "admin.dev@motofleet.invalid",
        passwordHash,
        "superadmin",
        now,
      ).changes,
    );

    const insertCosigner = db.prepare(`
      INSERT OR IGNORE INTO cosigners
        (id, rider_id, name, address, phone, relationship, identity_document, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    record(
      "cosigner:ana",
      insertCosigner.run(
        "dev-cosigner-ana-v1",
        "dev-rider-ana-v1",
        "María Rodríguez",
        "Calle 80 #20-10, Bogotá",
        "3002000101",
        "Madre",
        "DEV-COSIGNER-ANA-001",
        now,
      ).changes,
    );

    const insertMotorcycle = db.prepare(`
      INSERT OR IGNORE INTO motorcycles (
        id, plate, brand, model, year, color, engine_cc, soat_expiry,
        inspection_expiry, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    record(
      "motorcycle:available",
      insertMotorcycle.run(
        "dev-motorcycle-available-v1",
        "DEV101",
        "Yamaha",
        "FZ 2.0",
        2024,
        "Azul",
        150,
        "2027-12-31",
        "2027-12-31",
        "available",
        now,
        now,
      ).changes,
    );
    record(
      "motorcycle:rented",
      insertMotorcycle.run(
        "dev-motorcycle-rented-v1",
        "DEV202",
        "Honda",
        "CB 160F",
        2023,
        "Rojo",
        160,
        "2027-12-31",
        "2027-12-31",
        "rented",
        now,
        now,
      ).changes,
    );

    const insertContract = db.prepare(`
      INSERT OR IGNORE INTO rental_contracts (
        id, rider_id, motorcycle_id, start_date, end_date, monthly_amount,
        payment_day, status, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    record(
      "contract:active",
      insertContract.run(
        "dev-contract-active-v1",
        "dev-rider-ana-v1",
        "dev-motorcycle-rented-v1",
        "2026-08-01",
        "2027-08-01",
        750_000,
        5,
        "active",
        "Contrato de desarrollo activo.",
        now,
        now,
      ).changes,
    );

    const insertPayment = db.prepare(`
      INSERT OR IGNORE INTO rental_payments (
        id, contract_id, amount, payment_date, payment_method, period, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    record(
      "payment:august",
      insertPayment.run(
        "dev-payment-august-v1",
        "dev-contract-active-v1",
        750_000,
        "2026-08-05",
        "transfer",
        "2026-08",
        "Pago de ejemplo de agosto.",
        now,
      ).changes,
    );

    const insertPricingRule = db.prepare(`
      INSERT OR IGNORE INTO pricing_rules (
        id, errand_type, base_rate, rate_per_km, commission_percentage,
        active, created_at, updated_at
      ) VALUES (?, ?, 5000, 1500, 15, 1, ?, ?)
    `);
    for (const [id, errandType] of [
      ["dev-price-object-v1", "object_transport"],
      ["dev-price-purchase-v1", "purchase"],
      ["dev-price-errand-v1", "errand"],
      ["dev-price-trip-v1", "trip"],
    ] as const) {
      record(
        `pricing:${errandType}`,
        insertPricingRule.run(id, errandType, now, now).changes,
      );
    }

    const insertErrand = db.prepare(`
      INSERT OR IGNORE INTO errands (
        id, user_id, rider_id, type, description, origin_address, origin_lat,
        origin_lng, destination_address, destination_lat, destination_lng,
        estimated_distance, fare, platform_commission, rider_earnings, status,
        payment_method, cancellation_reason, requested_at, accepted_at,
        picked_up_at, delivered_at, cancelled_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const errands = [
      {
        id: "dev-errand-requested-v1",
        userId: "dev-user-lucia-v1",
        riderId: null,
        type: "purchase",
        description: "Comprar medicamentos en la farmacia del barrio.",
        origin: "Calle 72 #10-20, Bogotá",
        originLat: 4.655,
        originLng: -74.058,
        destination: "Farmacia Central, Bogotá",
        destinationLat: 4.65,
        destinationLng: -74.06,
        distance: 2.4,
        fare: 9_000,
        commission: 1_350,
        earnings: 7_650,
        status: "requested",
        paymentMethod: "transfer",
        cancellationReason: null,
        requestedAt: "2026-08-19 10:00:00",
        acceptedAt: null,
        pickedUpAt: null,
        deliveredAt: null,
        cancelledAt: null,
      },
      {
        id: "dev-errand-accepted-v1",
        userId: "dev-user-carlos-v1",
        riderId: "dev-rider-ana-v1",
        type: "object_transport",
        description: "Transportar una caja pequeña de documentos.",
        origin: "Carrera 15 #93-60, Bogotá",
        originLat: 4.676,
        originLng: -74.052,
        destination: "Calle 100 #19-61, Bogotá",
        destinationLat: 4.683,
        destinationLng: -74.054,
        distance: 3.1,
        fare: 10_000,
        commission: 1_500,
        earnings: 8_500,
        status: "accepted",
        paymentMethod: "cash",
        cancellationReason: null,
        requestedAt: "2026-08-19 09:10:00",
        acceptedAt: "2026-08-19 09:15:00",
        pickedUpAt: null,
        deliveredAt: null,
        cancelledAt: null,
      },
      {
        id: "dev-errand-picked-up-v1",
        userId: "dev-user-lucia-v1",
        riderId: "dev-rider-mateo-v1",
        type: "errand",
        description: "Entregar una carpeta en la recepción de la oficina.",
        origin: "Calle 80 #20-10, Bogotá",
        originLat: 4.666,
        originLng: -74.065,
        destination: "Avenida Chile #10-30, Bogotá",
        destinationLat: 4.658,
        destinationLng: -74.06,
        distance: 4.2,
        fare: 11_000,
        commission: 1_650,
        earnings: 9_350,
        status: "picked_up",
        paymentMethod: "transfer",
        cancellationReason: null,
        requestedAt: "2026-08-19 08:10:00",
        acceptedAt: "2026-08-19 08:15:00",
        pickedUpAt: "2026-08-19 08:30:00",
        deliveredAt: null,
        cancelledAt: null,
      },
      {
        id: "dev-errand-delivered-v1",
        userId: "dev-user-carlos-v1",
        riderId: "dev-rider-mateo-v1",
        type: "object_transport",
        description: "Entregar un paquete pequeño en el destino indicado.",
        origin: "Calle 100 #19-61, Bogotá",
        originLat: 4.683,
        originLng: -74.054,
        destination: "Calle 127 #7-30, Bogotá",
        destinationLat: 4.701,
        destinationLng: -74.04,
        distance: 5.6,
        fare: 13_000,
        commission: 1_950,
        earnings: 11_050,
        status: "delivered",
        paymentMethod: "cash",
        cancellationReason: null,
        requestedAt: "2026-08-18 15:00:00",
        acceptedAt: "2026-08-18 15:08:00",
        pickedUpAt: "2026-08-18 15:25:00",
        deliveredAt: "2026-08-18 16:05:00",
        cancelledAt: null,
      },
      {
        id: "dev-errand-cancelled-v1",
        userId: "dev-user-lucia-v1",
        riderId: "dev-rider-ana-v1",
        type: "purchase",
        description: "Comprar productos para una reunión de trabajo.",
        origin: "Calle 72 #10-20, Bogotá",
        originLat: 4.655,
        originLng: -74.058,
        destination: "Supermercado Norte, Bogotá",
        destinationLat: 4.672,
        destinationLng: -74.052,
        distance: 3.8,
        fare: 10_000,
        commission: 1_500,
        earnings: 8_500,
        status: "cancelled",
        paymentMethod: "transfer",
        cancellationReason:
          "El usuario canceló porque ya no necesita el servicio.",
        requestedAt: "2026-08-18 12:00:00",
        acceptedAt: "2026-08-18 12:05:00",
        pickedUpAt: null,
        deliveredAt: null,
        cancelledAt: "2026-08-18 12:15:00",
      },
    ] as const;

    for (const errand of errands) {
      record(
        `errand:${errand.status}`,
        insertErrand.run(
          errand.id,
          errand.userId,
          errand.riderId,
          errand.type,
          errand.description,
          errand.origin,
          errand.originLat,
          errand.originLng,
          errand.destination,
          errand.destinationLat,
          errand.destinationLng,
          errand.distance,
          errand.fare,
          errand.commission,
          errand.earnings,
          errand.status,
          errand.paymentMethod,
          errand.cancellationReason,
          errand.requestedAt,
          errand.acceptedAt,
          errand.pickedUpAt,
          errand.deliveredAt,
          errand.cancelledAt,
          now,
          now,
        ).changes,
      );
    }

    const insertNotification = db.prepare(`
      INSERT OR IGNORE INTO notifications (
        id, recipient_id, recipient_role, type, title, message, resource_type,
        resource_id, data_json, priority, deduplication_key, read_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'errand', ?, ?, ?, ?, ?, ?)
    `);
    const notifications = [
      [
        "dev-notification-user-v1",
        "dev-user-lucia-v1",
        "user",
        "errand.requested",
        "Solicitud creada",
        "Tu solicitud está pendiente de asignación.",
        "dev-errand-requested-v1",
        JSON.stringify({
          errandId: "dev-errand-requested-v1",
          status: "requested",
        }),
        "normal",
        "dev:notification:user:requested",
        null,
      ],
      [
        "dev-notification-rider-v1",
        "dev-rider-ana-v1",
        "rider",
        "errand.accepted",
        "Servicio aceptado",
        "Tienes un servicio asignado para revisar.",
        "dev-errand-accepted-v1",
        JSON.stringify({
          errandId: "dev-errand-accepted-v1",
          status: "accepted",
        }),
        "normal",
        "dev:notification:rider:accepted",
        null,
      ],
      [
        "dev-notification-admin-v1",
        "dev-admin-operator-v1",
        "admin",
        "errand.cancelled",
        "Solicitud cancelada",
        "Una solicitud fue cancelada y puede requerir seguimiento.",
        "dev-errand-cancelled-v1",
        JSON.stringify({
          errandId: "dev-errand-cancelled-v1",
          status: "cancelled",
        }),
        "high",
        "dev:notification:admin:cancelled",
        "2026-08-18 12:16:00",
      ],
    ] as const;

    for (const notification of notifications) {
      record(
        `notification:${notification[2]}`,
        insertNotification.run(...notification, now).changes,
      );
    }
  });

  seed();
  console.log(
    JSON.stringify(
      {
        ok: true,
        seed: "motofleet-dev-v1",
        database: resolvedDbPath,
        outcomes,
      },
      null,
      2,
    ),
  );
} finally {
  db.close();
}
