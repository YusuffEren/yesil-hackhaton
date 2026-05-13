import json
import os
import time
import random
from datetime import datetime
from kafka import KafkaProducer

# ============================================================================
# SENSÖR VERİSİ SİMÜLATÖRÜ
# ============================================================================
# Bu script, Manisa OSB'deki 10 farklı filtre istasyonu için sahte IoT verisi
# üretir ve Kafka topic'ine yazar.
#
# Üretilen Veriler:
#   - timestamp: ISO 8601 formatında zaman damgası
#   - station_id: MAN-01 ... MAN-10
#   - oil_saturation_percentage: Filtre yağ doygunluk oranı (0-100)
#   - water_flow_rate: Su akış hızı (L/dakika)
# ============================================================================

KAFKA_BROKER = os.getenv('KAFKA_BROKER', 'localhost:9092')
TOPIC = 'sensor-data'

# 10 Manisa OSB istasyonu
STATIONS = [f"MAN-{i:02d}" for i in range(1, 11)]

# Her istasyonun başlangıç durumu ve artış karakteristiği
# (Gerçekçi simülasyon için farklı hızlarda kirleniyorlar)
station_states = {
    station: {
        'oil_saturation': random.uniform(10.0, 40.0),
        'increment': random.uniform(0.3, 1.5),  # Her tick'te artış miktarı
        'flow_rate': random.uniform(50.0, 150.0)
    }
    for station in STATIONS
}

producer = KafkaProducer(
    bootstrap_servers=[KAFKA_BROKER],
    value_serializer=lambda v: json.dumps(v, default=str).encode('utf-8'),
    key_serializer=lambda k: k.encode('utf-8') if k else None
)


def generate_sensor_data(station_id: str):
    """Tek bir istasyon için sensör verisi üretir."""
    state = station_states[station_id]
    
    # Yağ doygunluğunu artır
    state['oil_saturation'] += state['increment']
    
    # %5 ihtimalle ani kirlenme (gerçekçi senaryo)
    if random.random() < 0.05:
        state['oil_saturation'] += random.uniform(5.0, 15.0)
    
    # Maksimum %100 sınırı
    state['oil_saturation'] = min(state['oil_saturation'], 100.0)
    
    # Su akış hızında küçük dalgalanmalar
    state['flow_rate'] += random.uniform(-2.0, 2.0)
    state['flow_rate'] = max(20.0, min(state['flow_rate'], 180.0))
    
    payload = {
        'timestamp': datetime.utcnow().isoformat(),
        'station_id': station_id,
        'oil_saturation_percentage': round(state['oil_saturation'], 2),
        'water_flow_rate': round(state['flow_rate'], 2)
    }
    return payload


def main():
    print(f"[PRODUCER] Kafka broker: {KAFKA_BROKER}, Topic: {TOPIC}")
    print("[PRODUCER] 10 istasyon için sensör verisi üretiliyor...")
    print("[INFO] Durdurmak için Ctrl+C basabilirsiniz.\n")
    
    try:
        while True:
            for station in STATIONS:
                data = generate_sensor_data(station)
                producer.send(TOPIC, key=station, value=data)
                print(
                    f"[SENT] {data['station_id']} | "
                    f"Yağ: %{data['oil_saturation_percentage']:>5.1f} | "
                    f"Akış: {data['water_flow_rate']:>6.1f} L/dk"
                )
            
            producer.flush()
            time.sleep(2)  # Her 2 saniyede bir tüm istasyonlar için veri üret
            
    except KeyboardInterrupt:
        print("\n[PRODUCER] Durduruldu.")
    finally:
        producer.close()


if __name__ == "__main__":
    main()
