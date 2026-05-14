from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional
import json
import os
import threading
import time

from kafka import KafkaConsumer

from database import get_db_connection, init_db

# ============================================================================
# FASTAPI BACKEND
# ============================================================================
# Akıllı Sürdürülebilir Filtreleme Ekosistemi'nin REST API katmanı.
# 
# Görevleri:
#   - Kafka'dan gelen sensör verilerini PostgreSQL'e kaydetmek
#   - Dashboard'un ihtiyaç duyduğu endpoint'leri sunmak
#   - Kritik uyarıları Streamlit'e iletmek
# ============================================================================

app = FastAPI(
    title="İkiz Dönüşüm - Akıllı Sürdürülebilir Filtreleme API",
    description="Manisa OSB Saç Filtre Ekosistemi Backend",
    version="1.0.0"
)

# CORS: Streamlit'in API'ye erişimine izin ver
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Veri Modelleri
# ---------------------------------------------------------------------------
class StationStatus(BaseModel):
    station_id: str
    latest_oil_saturation: float
    latest_water_flow_rate: float
    last_updated: datetime
    status: str  # normal | warning | critical


class AlertResponse(BaseModel):
    id: int
    timestamp: datetime
    station_id: str
    oil_saturation_percentage: float
    alert_message: str
    created_at: datetime


class AddDeviceRequest(BaseModel):
    station_id: str
    name: Optional[str] = None
    lat: float
    lng: float
    filter_count: Optional[int] = 1
    initial_oil_saturation: Optional[float] = 0.0
    initial_water_flow_rate: Optional[float] = 0.0


# ---------------------------------------------------------------------------
# Startup: Veritabanı init + Kafka Consumer Thread
# ---------------------------------------------------------------------------
@app.on_event("startup")
def startup():
    init_db()
    # Kafka consumer'ı arka planda başlat (bloklamaması için thread)
    threading.Thread(target=kafka_consumer_loop, daemon=True).start()


def kafka_consumer_loop():
    """Kafka'dan gelen sensör verilerini PostgreSQL sensor_readings tablosuna yazar."""
    KAFKA_BROKER = os.getenv("KAFKA_BROKER", "localhost:9092")
    TOPIC = "sensor-data"
    
    while True:
        try:
            print(f"[BACKEND] Kafka'ya bağlanılıyor: {KAFKA_BROKER}...")
            consumer = KafkaConsumer(
                TOPIC,
                bootstrap_servers=[KAFKA_BROKER],
                value_deserializer=lambda m: json.loads(m.decode("utf-8")),
                auto_offset_reset="latest",
                group_id="backend-consumer"
            )
            
            print("[BACKEND] Kafka consumer başlatıldı!")
            
            for message in consumer:
                data = message.value
                try:
                    conn = get_db_connection()
                    cur = conn.cursor()
                    cur.execute("""
                        INSERT INTO sensor_readings 
                            (timestamp, station_id, oil_saturation_percentage, water_flow_rate)
                        VALUES (%s, %s, %s, %s)
                    """, (
                        data["timestamp"],
                        data["station_id"],
                        data["oil_saturation_percentage"],
                        data["water_flow_rate"]
                    ))
                    conn.commit()
                    cur.close()
                    conn.close()
                except Exception as e:
                    print(f"[BACKEND] DB yazma hatası: {e}")
                    
        except Exception as e:
            print(f"[BACKEND] Kafka consumer bağlantı hatası: {e}. 5 saniye sonra tekrar denenecek...")
            time.sleep(5)


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------
@app.get("/")
def root():
    return {
        "message": "İkiz Dönüşüm API çalışıyor!",
        "status": "ok",
        "project": "Akıllı Sürdürülebilir Filtreleme Ekosistemi"
    }


@app.get("/api/stations", response_model=List[StationStatus])
def get_stations():
    """Tüm istasyonların anlık durumunu döner."""
    conn = get_db_connection()
    cur = conn.cursor()
    
    # Her istasyonun en son kaydını al
    cur.execute("""
        SELECT DISTINCT ON (station_id)
            station_id,
            oil_saturation_percentage,
            water_flow_rate,
            timestamp AS last_updated
        FROM sensor_readings
        ORDER BY station_id, timestamp DESC
    """)
    
    rows = cur.fetchall()
    cur.close()
    conn.close()
    
    result = []
    for row in rows:
        oil = float(row["oil_saturation_percentage"])
        
        if oil > 85.0:
            status = "critical"
        elif oil > 70.0:
            status = "warning"
        else:
            status = "normal"
        
        result.append(StationStatus(
            station_id=row["station_id"],
            latest_oil_saturation=oil,
            latest_water_flow_rate=float(row["water_flow_rate"]),
            last_updated=row["last_updated"],
            status=status
        ))
    
    return result


@app.get("/api/alerts", response_model=List[AlertResponse])
def get_alerts(limit: int = 50):
    """Son kritik uyarıları döner (Spark tarafından üretilir)."""
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute("""
        SELECT * FROM alerts
        ORDER BY created_at DESC
        LIMIT %s
    """, (limit,))
    
    rows = cur.fetchall()
    cur.close()
    conn.close()
    
    return rows


@app.get("/api/history/{station_id}")
def get_station_history(station_id: str, limit: int = 100):
    """Belirli bir istasyonun geçmiş verilerini döner."""
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute("""
        SELECT timestamp, oil_saturation_percentage, water_flow_rate
        FROM sensor_readings
        WHERE station_id = %s
        ORDER BY timestamp DESC
        LIMIT %s
    """, (station_id, limit))
    
    rows = cur.fetchall()
    cur.close()
    conn.close()
    
    return rows


@app.post("/api/stations")
def add_station(device: AddDeviceRequest):
    """Yeni bir filtrasyon cihazı ekler. Başlangıç okuması oluşturur."""
    conn = get_db_connection()
    cur = conn.cursor()
    
    # Check if station already exists
    cur.execute("SELECT COUNT(*) as cnt FROM sensor_readings WHERE station_id = %s", (device.station_id,))
    row = cur.fetchone()
    if row and row["cnt"] > 0:
        cur.close()
        conn.close()
        raise HTTPException(status_code=400, detail=f"Station {device.station_id} zaten mevcut.")
    
    # Insert initial reading
    cur.execute("""
        INSERT INTO sensor_readings 
            (timestamp, station_id, oil_saturation_percentage, water_flow_rate)
        VALUES (%s, %s, %s, %s)
    """, (
        datetime.utcnow(),
        device.station_id,
        device.initial_oil_saturation,
        device.initial_water_flow_rate
    ))
    conn.commit()
    cur.close()
    conn.close()
    
    return {
        "message": f"Cihaz {device.station_id} başarıyla eklendi.",
        "station_id": device.station_id,
        "lat": device.lat,
        "lng": device.lng
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
