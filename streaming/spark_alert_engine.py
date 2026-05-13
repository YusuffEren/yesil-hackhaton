# ============================================================================
# APACHE SPARK - GERÇEK ZAMANLI UYARI MOTORU
# ============================================================================
# Bu script, Kafka'dan akan sensör verisini Spark Structured Streaming ile
# dinler. oil_saturation_percentage değeri %85'i geçtiğinde "Kritik Seviye"
# uyarısı üretir ve PostgreSQL alerts tablosuna yazar.
#
# Çalışma Akışı:
#   1. Kafka topic'inden JSON mesajları okur
#   2. Schema'ya göre parse eder
#   3. %85 kritik eşik filtresi uygular
#   4. Uyarıları foreachBatch ile PostgreSQL'e kaydeder
# ============================================================================

import os
import psycopg2
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, from_json
from pyspark.sql.types import StructType, StructField, StringType, DoubleType

# PostgreSQL bağlantı bilgileri
DB_CONFIG = {
    'dbname': os.getenv('POSTGRES_DB', 'twin_db'),
    'user': os.getenv('POSTGRES_USER', 'twin'),
    'password': os.getenv('POSTGRES_PASSWORD', 'twin123'),
    'host': os.getenv('POSTGRES_HOST', 'localhost'),
    'port': os.getenv('POSTGRES_PORT', '5432')
}

# Kafka yapılandırması
KAFKA_BROKER = os.getenv('KAFKA_BROKER', 'localhost:9092')
TOPIC = 'sensor-data'
THRESHOLD = 85.0

# JSON Schema tanımı
schema = StructType([
    StructField("timestamp", StringType(), True),
    StructField("station_id", StringType(), True),
    StructField("oil_saturation_percentage", DoubleType(), True),
    StructField("water_flow_rate", DoubleType(), True)
])


def insert_alert(batch_df, batch_id):
    """Her micro-batch için kritik uyarıları PostgreSQL'e yazar."""
    if batch_df.isEmpty():
        return
    
    records = batch_df.collect()
    
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    
    insert_query = """
        INSERT INTO alerts (timestamp, station_id, oil_saturation_percentage, alert_message)
        VALUES (%s, %s, %s, %s)
    """
    
    for row in records:
        message = (
            f"Kritik Seviye - Değişim Gerekiyor! "
            f"Yağ doygunluğu %{row.oil_saturation_percentage}"
        )
        cur.execute(insert_query, (
            row.timestamp,
            row.station_id,
            row.oil_saturation_percentage,
            message
        ))
        print(
            f"[ALERT] {row.station_id} -> %{row.oil_saturation_percentage} "
            f"(Batch: {batch_id})"
        )
    
    conn.commit()
    cur.close()
    conn.close()


def main():
    spark = SparkSession.builder \
        .appName("TwinTransformation-AlertEngine") \
        .config("spark.sql.streaming.checkpointLocation", "/tmp/spark-checkpoints") \
        .config("spark.jars.packages", "org.apache.spark:spark-sql-kafka-0-10_2.12:3.5.0") \
        .getOrCreate()
    
    spark.sparkContext.setLogLevel("WARN")
    
    # Kafka'dan veri oku
    raw_df = spark.readStream \
        .format("kafka") \
        .option("kafka.bootstrap.servers", KAFKA_BROKER) \
        .option("subscribe", TOPIC) \
        .option("startingOffsets", "latest") \
        .load()
    
    # JSON parse et
    parsed_df = raw_df.select(
        from_json(col("value").cast("string"), schema).alias("data")
    ).select("data.*")
    
    # Kritik seviye filtresi (%85 üzeri)
    critical_df = parsed_df.filter(col("oil_saturation_percentage") > THRESHOLD)
    
    # Uyarıları PostgreSQL'e yaz
    query = critical_df.writeStream \
        .foreachBatch(insert_alert) \
        .outputMode("append") \
        .start()
    
    print("=" * 60)
    print("[SPARK] Uyarı motoru çalışıyor...")
    print(f"[SPARK] Kritik seviye eşiği: %{THRESHOLD}")
    print("[SPARK] Kafka'dan veri bekleniyor...")
    print("=" * 60)
    
    query.awaitTermination()


if __name__ == "__main__":
    main()
