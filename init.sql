CREATE TABLE IF NOT EXISTS sensor_readings (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP NOT NULL,
    station_id VARCHAR(20) NOT NULL,
    oil_saturation_percentage DECIMAL(5,2) NOT NULL,
    water_flow_rate DECIMAL(8,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_readings_station_time 
ON sensor_readings(station_id, timestamp);

CREATE TABLE IF NOT EXISTS alerts (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP NOT NULL,
    station_id VARCHAR(20) NOT NULL,
    oil_saturation_percentage DECIMAL(5,2) NOT NULL,
    alert_message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alerts_station_time 
ON alerts(station_id, timestamp);
