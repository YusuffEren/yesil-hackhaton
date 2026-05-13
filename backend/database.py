import os
import psycopg2
from psycopg2.extras import RealDictCursor

# ============================================================================
# VERİTABANI YARDIMCI MODÜLÜ
# ============================================================================
# FastAPI uygulamasının PostgreSQL ile etkileşimi için merkezi bağlantı
# yönetimi sağlar.
# ============================================================================

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://twin:twin123@localhost:5432/twin_db"
)


def get_db_connection():
    """PostgreSQL bağlantısı oluşturur (dict-like cursor ile)."""
    return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)


def init_db():
    """Uygulama başlangıcında tabloların varlığını garanti altına alır.
    
    Not: Asıl şema init.sql ile Docker başlangıcında yüklenir.
    Bu fonksiyon yedek/development senaryoları içindir.
    """
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute("""
        CREATE TABLE IF NOT EXISTS sensor_readings (
            id SERIAL PRIMARY KEY,
            timestamp TIMESTAMP NOT NULL,
            station_id VARCHAR(20) NOT NULL,
            oil_saturation_percentage DECIMAL(5,2) NOT NULL,
            water_flow_rate DECIMAL(8,2) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    cur.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id SERIAL PRIMARY KEY,
            timestamp TIMESTAMP NOT NULL,
            station_id VARCHAR(20) NOT NULL,
            oil_saturation_percentage DECIMAL(5,2) NOT NULL,
            alert_message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.commit()
    cur.close()
    conn.close()
