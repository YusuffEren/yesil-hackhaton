FROM python:3.11-slim

WORKDIR /app

# Java gereklidir (PySpark için)
RUN apt-get update && apt-get install -y --no-install-recommends \
    default-jdk-headless \
    && rm -rf /var/lib/apt/lists/*

ENV JAVA_HOME=/usr/lib/jvm/default-java
ENV PATH=$JAVA_HOME/bin:$PATH

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY spark_alert_engine.py .

CMD ["python", "spark_alert_engine.py"]
