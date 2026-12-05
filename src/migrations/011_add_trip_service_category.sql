-- Add the trip service category without changing existing errand rows.
-- The affected tables are rebuilt because SQLite cannot alter a CHECK constraint.
CREATE TABLE pricing_rules_trip (
  id TEXT PRIMARY KEY,
  errand_type TEXT NOT NULL CHECK(errand_type IN ('object_transport','purchase','errand','trip')),
  base_rate REAL NOT NULL CHECK(base_rate BETWEEN 0.01 AND 999999.99),
  rate_per_km REAL NOT NULL CHECK(rate_per_km BETWEEN 0.00 AND 9999.99),
  commission_percentage REAL NOT NULL CHECK(commission_percentage BETWEEN 1.00 AND 50.00),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  inside_bello_flat_fare_cop INTEGER NOT NULL DEFAULT 10000
    CHECK(inside_bello_flat_fare_cop >= 1),
  outside_minimum_fare_cop INTEGER NOT NULL DEFAULT 12000
    CHECK(outside_minimum_fare_cop >= 1)
);
INSERT INTO pricing_rules_trip (
  id, errand_type, base_rate, rate_per_km, commission_percentage, active,
  created_at, updated_at, inside_bello_flat_fare_cop, outside_minimum_fare_cop
)
SELECT
  id, errand_type, base_rate, rate_per_km, commission_percentage, active,
  created_at, updated_at, inside_bello_flat_fare_cop, outside_minimum_fare_cop
FROM pricing_rules;
DROP TABLE pricing_rules;
ALTER TABLE pricing_rules_trip RENAME TO pricing_rules;
CREATE UNIQUE INDEX idx_pricing_rules_one_active_per_type
  ON pricing_rules(errand_type)
  WHERE active = 1;

CREATE TABLE errand_quotes_trip (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  errand_type TEXT NOT NULL CHECK(errand_type IN ('object_transport', 'purchase', 'errand', 'trip')),
  origin_lat REAL NOT NULL CHECK(origin_lat BETWEEN -90 AND 90),
  origin_lng REAL NOT NULL CHECK(origin_lng BETWEEN -180 AND 180),
  destination_lat REAL NOT NULL CHECK(destination_lat BETWEEN -90 AND 90),
  destination_lng REAL NOT NULL CHECK(destination_lng BETWEEN -180 AND 180),
  estimated_distance_km REAL NOT NULL CHECK(estimated_distance_km >= 0.5),
  estimated_duration_minutes REAL NOT NULL CHECK(estimated_duration_minutes >= 0),
  routing_provider TEXT NOT NULL CHECK(routing_provider IN ('mapbox', 'osrm', 'haversine')),
  routing_profile TEXT NOT NULL CHECK(routing_profile IN ('driving', 'driving-traffic')),
  fare_cop INTEGER NOT NULL CHECK(fare_cop >= 0),
  platform_commission_cop INTEGER NOT NULL CHECK(platform_commission_cop >= 0),
  rider_earnings_cop INTEGER NOT NULL CHECK(rider_earnings_cop >= 0),
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL,
  origin_exact_lat REAL CHECK(origin_exact_lat IS NULL OR origin_exact_lat BETWEEN -90 AND 90),
  origin_exact_lng REAL CHECK(origin_exact_lng IS NULL OR origin_exact_lng BETWEEN -180 AND 180),
  destination_exact_lat REAL CHECK(destination_exact_lat IS NULL OR destination_exact_lat BETWEEN -90 AND 90),
  destination_exact_lng REAL CHECK(destination_exact_lng IS NULL OR destination_exact_lng BETWEEN -180 AND 180)
);
INSERT INTO errand_quotes_trip (
  id, user_id, errand_type, origin_lat, origin_lng, destination_lat, destination_lng,
  estimated_distance_km, estimated_duration_minutes, routing_provider, routing_profile,
  fare_cop, platform_commission_cop, rider_earnings_cop, expires_at, consumed_at,
  created_at, origin_exact_lat, origin_exact_lng, destination_exact_lat, destination_exact_lng
)
SELECT
  id, user_id, errand_type, origin_lat, origin_lng, destination_lat, destination_lng,
  estimated_distance_km, estimated_duration_minutes, routing_provider, routing_profile,
  fare_cop, platform_commission_cop, rider_earnings_cop, expires_at, consumed_at,
  created_at, origin_exact_lat, origin_exact_lng, destination_exact_lat, destination_exact_lng
FROM errand_quotes;
DROP TABLE errand_quotes;
ALTER TABLE errand_quotes_trip RENAME TO errand_quotes;
CREATE INDEX idx_errand_quotes_user_expiry
  ON errand_quotes(user_id, expires_at);

CREATE TABLE errands_trip (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  rider_id TEXT REFERENCES riders(id),
  type TEXT NOT NULL CHECK(type IN ('object_transport','purchase','errand','trip')),
  passenger_phone TEXT,
  description TEXT NOT NULL,
  origin_address TEXT NOT NULL,
  origin_lat REAL,
  origin_lng REAL,
  destination_address TEXT NOT NULL,
  destination_lat REAL,
  destination_lng REAL,
  estimated_distance REAL,
  fare REAL NOT NULL,
  platform_commission REAL NOT NULL,
  rider_earnings REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','accepted','picked_up','delivered','cancelled')),
  payment_method TEXT NOT NULL CHECK(payment_method IN ('cash','transfer')),
  cancellation_reason TEXT,
  requested_at TEXT NOT NULL DEFAULT (datetime('now')),
  accepted_at TEXT,
  picked_up_at TEXT,
  delivered_at TEXT,
  cancelled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  estimated_distance_km REAL CHECK(estimated_distance_km IS NULL OR estimated_distance_km >= 0),
  estimated_duration_minutes REAL CHECK(estimated_duration_minutes IS NULL OR estimated_duration_minutes >= 0),
  routing_provider TEXT CHECK(routing_provider IS NULL OR routing_provider IN ('mapbox', 'osrm', 'haversine', 'legacy')),
  routing_profile TEXT CHECK(routing_profile IS NULL OR routing_profile IN ('driving', 'driving-traffic', 'legacy')),
  route_calculated_at TEXT,
  fare_cop INTEGER CHECK(fare_cop IS NULL OR fare_cop >= 0),
  platform_commission_cop INTEGER CHECK(platform_commission_cop IS NULL OR platform_commission_cop >= 0),
  rider_earnings_cop INTEGER CHECK(rider_earnings_cop IS NULL OR rider_earnings_cop >= 0),
  pin TEXT,
  origin_address_input TEXT,
  origin_address_resolved TEXT,
  origin_exact_lat REAL CHECK(origin_exact_lat IS NULL OR origin_exact_lat BETWEEN -90 AND 90),
  origin_exact_lng REAL CHECK(origin_exact_lng IS NULL OR origin_exact_lng BETWEEN -180 AND 180),
  origin_routable_lat REAL CHECK(origin_routable_lat IS NULL OR origin_routable_lat BETWEEN -90 AND 90),
  origin_routable_lng REAL CHECK(origin_routable_lng IS NULL OR origin_routable_lng BETWEEN -180 AND 180),
  origin_instructions TEXT,
  origin_confirmed INTEGER NOT NULL DEFAULT 0 CHECK(origin_confirmed IN (0, 1)),
  destination_address_input TEXT,
  destination_address_resolved TEXT,
  destination_exact_lat REAL CHECK(destination_exact_lat IS NULL OR destination_exact_lat BETWEEN -90 AND 90),
  destination_exact_lng REAL CHECK(destination_exact_lng IS NULL OR destination_exact_lng BETWEEN -180 AND 180),
  destination_routable_lat REAL CHECK(destination_routable_lat IS NULL OR destination_routable_lat BETWEEN -90 AND 90),
  destination_routable_lng REAL CHECK(destination_routable_lng IS NULL OR destination_routable_lng BETWEEN -180 AND 180),
  destination_instructions TEXT,
  destination_confirmed INTEGER NOT NULL DEFAULT 0 CHECK(destination_confirmed IN (0, 1))
);
-- notification_queue references errands. Rebuild it before replacing the old
-- parent table so this migration also works with foreign_keys=ON.
CREATE TABLE notification_queue_trip (
  id TEXT PRIMARY KEY,
  errand_id TEXT NOT NULL REFERENCES errands_trip(id),
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  next_retry_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  sent_at TEXT
);
INSERT INTO errands_trip (
  id, user_id, rider_id, type, description, origin_address, origin_lat, origin_lng,
  destination_address, destination_lat, destination_lng, estimated_distance, fare,
  platform_commission, rider_earnings, status, payment_method, cancellation_reason,
  requested_at, accepted_at, picked_up_at, delivered_at, cancelled_at, created_at,
  updated_at, estimated_distance_km, estimated_duration_minutes, routing_provider,
  routing_profile, route_calculated_at, fare_cop, platform_commission_cop,
  rider_earnings_cop, pin, origin_address_input, origin_address_resolved,
  origin_exact_lat, origin_exact_lng, origin_routable_lat, origin_routable_lng,
  origin_instructions, origin_confirmed, destination_address_input,
  destination_address_resolved, destination_exact_lat, destination_exact_lng,
  destination_routable_lat, destination_routable_lng, destination_instructions,
  destination_confirmed
)
SELECT
  id, user_id, rider_id, type, description, origin_address, origin_lat, origin_lng,
  destination_address, destination_lat, destination_lng, estimated_distance, fare,
  platform_commission, rider_earnings, status, payment_method, cancellation_reason,
  requested_at, accepted_at, picked_up_at, delivered_at, cancelled_at, created_at,
  updated_at, estimated_distance_km, estimated_duration_minutes, routing_provider,
  routing_profile, route_calculated_at, fare_cop, platform_commission_cop,
  rider_earnings_cop, pin, origin_address_input, origin_address_resolved,
  origin_exact_lat, origin_exact_lng, origin_routable_lat, origin_routable_lng,
  origin_instructions, origin_confirmed, destination_address_input,
  destination_address_resolved, destination_exact_lat, destination_exact_lng,
  destination_routable_lat, destination_routable_lng, destination_instructions,
  destination_confirmed
FROM errands;
INSERT INTO notification_queue_trip (
  id, errand_id, recipient_email, subject, body, status, attempts,
  next_retry_at, created_at, sent_at
)
SELECT
  id, errand_id, recipient_email, subject, body, status, attempts,
  next_retry_at, created_at, sent_at
FROM notification_queue;
DROP TABLE notification_queue;
DROP TABLE errands;
ALTER TABLE errands_trip RENAME TO errands;
ALTER TABLE notification_queue_trip RENAME TO notification_queue;
CREATE INDEX idx_notification_queue_status
  ON notification_queue(status, next_retry_at);
CREATE INDEX idx_errands_status ON errands(status);
CREATE INDEX idx_errands_user_id ON errands(user_id);
CREATE INDEX idx_errands_rider_id ON errands(rider_id);
CREATE INDEX idx_errands_requested_at ON errands(requested_at);
CREATE INDEX idx_errands_pin ON errands(pin);
