# 🌱 İkiz Dönüşüm: Akıllı Sürdürülebilir Filtreleme Ekosistemi

> **Hackathon MVP** | Yeşil + Dijital (Twin Transformation)

Berberlerden toplanan atık insan saçlarını işleyerek endüstriyel yağ/kimyasal tutucu filtreler üretiyoruz. Bu fiziksel döngüyü, IoT sensörleri ve büyük veri teknolojileriyle dijitalleştiriyoruz.

---

## 🎯 Problem & Çözüm

**Problem:** Manisa OSB ve limanlardaki atık su çıkışları, yüksek yağ içeriği nedeniyle çevresel risk oluşturuyor. Geleneksel filtreler pahalı ve sürdürülebilir değil.

**Çözümümüz:**
1. **Yeşil Dönüşüm:** Atık saçları biyokompozit filtre malzemesine dönüştürüyoruz.
2. **Dijital Dönüşüm:** Bu filtreleri IoT sensörlerle izleyen, yapay zeka destekli bir ekosistem kuruyoruz.

---

## 🏗️ Sistem Mimarisi

```
┌──────────────────┐      ┌──────────────┐      ┌──────────────────┐
│  Sensör Simülatör│─────▶│ Apache Kafka │─────▶│ Spark Streaming  │
│  (Python)        │      │ (sensor-data)│      │ (%85 Kritik Eşik)│
└──────────────────┘      └──────────────┘      └────────┬─────────┘
                                                         │
                              ┌──────────────────────────┘
                              ▼
                    ┌─────────────────┐
                    │  PostgreSQL     │
                    │  - sensor_readings
                    │  - alerts       │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              ▼                              ▼
    ┌─────────────────┐            ┌─────────────────┐
    │  FastAPI        │            │  Streamlit      │
    │  REST API       │◀───────────│  Dashboard      │
    │  (CRUD + Kafka) │   (HTTP)   │  (Polling 2sn)  │
    └─────────────────┘            └─────────────────┘
```

### Teknoloji Yığını

| Katman | Teknoloji |
|--------|-----------|
| Veri Üretimi | Python (`kafka-python`) |
| Mesajlaşma | Apache Kafka |
| Akış İşleme | Apache Spark Structured Streaming |
| Backend | Python FastAPI |
| Veritabanı | PostgreSQL |
| Dashboard | Streamlit |
| Altyapı | Docker Compose |

---

## 🚀 Kurulum & Çalıştırma

### Gereksinimler
- Docker & Docker Compose
- Python 3.11+ (modülleri localde çalıştıracaksanız)

### Adım 1: Altyapıyı Ayağa Kaldırın

```bash
cd hackhaton
docker-compose up -d postgres zookeeper kafka
```

> Kafka topic'i otomatik oluşacaktır (Producer ilk mesajı gönderdiğinde).

### Adım 2: Python Bağımlılıklarını Yükleyin

Her modül için ayrı virtual environment önerilir:

```bash
# Sensör Simülatörü
cd sensor_simulator
pip install -r requirements.txt

# Spark Uyarı Motoru
cd ../streaming
pip install -r requirements.txt

# FastAPI Backend
cd ../backend
pip install -r requirements.txt

# Streamlit Dashboard
cd ../dashboard
pip install -r requirements.txt
```

### Adım 3: Uygulamaları Başlatın

**Terminal 1 - Sensör Simülatörü:**
```bash
cd sensor_simulator
python producer.py
```

**Terminal 2 - Spark Uyarı Motoru:**
```bash
cd streaming
python spark_alert_engine.py
```

**Terminal 3 - FastAPI Backend:**
```bash
cd backend
uvicorn main:app --reload --port 8000
```

**Terminal 4 - Streamlit Dashboard:**
```bash
cd dashboard
streamlit run streamlit_app.py
```

---

## 📡 API Endpoints

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/` | API durum bilgisi |
| `GET` | `/api/stations` | Tüm istasyonların anlık durumu |
| `GET` | `/api/alerts` | Son kritik uyarılar (Spark üretimi) |
| `GET` | `/api/history/{station_id}` | İstasyon geçmiş verileri |

---

## 🎬 Hackathon Demo Senaryosu

1. **Sensör Simülatörü** çalışmaya başlar. 10 istasyon (MAN-01 ... MAN-10) için her 2 saniyede bir veri üretir.
2. Veriler **Apache Kafka**'nın `sensor-data` topic'ine iletilir.
3. **FastAPI Backend**, Kafka'dan verileri tüketerek **PostgreSQL** `sensor_readings` tablosuna yazar.
4. **Apache Spark** aynı Kafka topic'ini dinler. `oil_saturation_percentage > %85` olan kayıtları tespit eder ve `alerts` tablosuna kaydeder.
5. **Streamlit Dashboard**, FastAPI'ye her 2 saniyede bir istek atarak:
   - 🚨 Kritik uyarıları kırmızı banner'larda gösterir.
   - 📍 Her istasyonun durumunu renkli kartlarda görselleştirir.
   - 📊 Yağ doygunluğunu progress bar ile gösterir.

---

## 🗂️ Proje Yapısı

```
hackhaton/
├── docker-compose.yml              # Altyapı servisleri
├── init.sql                        # PostgreSQL tablo şeması
├── README.md                       # Bu dosya
│
├── sensor_simulator/
│   ├── producer.py                 # IoT verisi üretici + Kafka Producer
│   └── requirements.txt
│
├── streaming/
│   ├── spark_alert_engine.py       # Spark Structured Streaming + Uyarı
│   └── requirements.txt
│
├── backend/
│   ├── main.py                     # FastAPI REST API
│   ├── database.py                 # PostgreSQL bağlantı yöneticisi
│   ├── Dockerfile
│   └── requirements.txt
│
└── dashboard/
    ├── streamlit_app.py            # Gerçek zamanlı dashboard
    ├── Dockerfile
    └── requirements.txt
```

---

## 🔮 Gelecek Faz (Yapay Zeka)

- **Tahminleyici Bakım (Predictive Maintenance):** LSTM/Prophet ile filtre ömrü tahmini.
- **Doluluk Tahmini:** Yağ doygunluğunun zaman içindeki trendini analiz ederek optimum değişim zamanını önerme.
- **Rota Optimizasyonu:** Değişim gereken filtreler için servis araç rotası optimizasyonu.

---

## 👥 Ekip & Katkı

Bu proje, **İkiz Dönüşüm** vizyonuyla sürdürülebilirlik ve dijitalleşmeyi birleştiren bir hackathon çalışmasıdır.

