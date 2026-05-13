import os
import streamlit as st
import requests
import pandas as pd
from datetime import datetime
import time

# ============================================================================
# STREAMLIT DASHBOARD
# ============================================================================
# Akıllı Sürdürülebilir Filtreleme Ekosistemi'nin gerçek zamanlı görselleştirme
# arayüzü. FastAPI'den HTTP polling ile veri çeker.
#
# Özellikler:
#   - Kritik uyarı banner'ları
#   - İstasyon kartları (renkli durum göstergeleri)
#   - Yağ doygunluğu progress barları
#   - Detaylı veri tablosu
# ============================================================================

st.set_page_config(
    page_title="İkiz Dönüşüm - Akıllı Filtreleme",
    page_icon="🌱",
    layout="wide",
    initial_sidebar_state="expanded"
)

# FastAPI base URL (Docker içinde backend:8000, localde localhost:8000)
API_BASE = os.getenv("API_BASE_URL", "http://localhost:8000")

# ---------------------------------------------------------------------------
# Header
# ---------------------------------------------------------------------------
st.title("🌱 İkiz Dönüşüm: Akıllı Sürdürülebilir Filtreleme Ekosistemi")
st.markdown(
    "**Manisa OSB - Gerçek Zamanlı Filtre İzleme ve Uyarı Paneli**  \n"
    "_Atık saçlar → Endüstriyel filtreler → IoT izleme → Sürdürülebilir su yönetimi_"
)

# ---------------------------------------------------------------------------
# Sidebar
# ---------------------------------------------------------------------------
st.sidebar.header("⚙️ Sistem Durumu")
st.sidebar.info(
    "Veri Akışı:\n"
    "  1. Sensör Simülatörü\n"
    "  2. Apache Kafka\n"
    "  3. Apache Spark (Uyarı)\n"
    "  4. PostgreSQL\n"
    "  5. FastAPI Backend\n"
    "  6. Streamlit Dashboard"
)
st.sidebar.markdown("---")
auto_refresh = st.sidebar.checkbox("🔄 Otomatik Yenileme (2 sn)", value=True)

# ---------------------------------------------------------------------------
# Uyarılar Bölümü
# ---------------------------------------------------------------------------
st.subheader("🚨 Kritik Uyarılar")

try:
    alerts_resp = requests.get(f"{API_BASE}/api/alerts", timeout=5)
    alerts = alerts_resp.json()
    
    if alerts:
        for alert in alerts[:5]:  # Son 5 uyarıyı banner şeklinde göster
            st.error(
                f"⚠️ **{alert['station_id']}** | "
                f"Yağ Doygunluğu: **%{alert['oil_saturation_percentage']}** | "
                f"{alert['alert_message']} | "
                f"🕒 {alert['created_at'][:19]}"
            )
    else:
        st.success("✅ Şu an aktif kritik uyarı bulunmuyor.")
except Exception as e:
    st.warning(f"Uyarı verisi alınamadı: {e}")

st.markdown("---")

# ---------------------------------------------------------------------------
# İstasyon Durumları (Kart Görünümü)
# ---------------------------------------------------------------------------
st.subheader("📍 Filtre İstasyonları (Manisa OSB)")

try:
    stations_resp = requests.get(f"{API_BASE}/api/stations", timeout=5)
    stations = stations_resp.json()
    
    if not stations:
        st.info("⏳ Henüz veri alınmadı, lütfen sensör simülatörünü çalıştırın.")
    else:
        # 5 sütunlu grid düzeni
        cols = st.columns(5)
        for idx, station in enumerate(stations):
            col = cols[idx % 5]
            with col:
                oil = station["latest_oil_saturation"]
                flow = station["latest_water_flow_rate"]
                status = station["status"]
                
                # Durum bazlı renk ve emoji
                if status == "critical":
                    card_color = "#ffcccc"
                    border_color = "#cc0000"
                    emoji = "🔴"
                elif status == "warning":
                    card_color = "#ffffcc"
                    border_color = "#cccc00"
                    emoji = "🟡"
                else:
                    card_color = "#ccffcc"
                    border_color = "#00cc00"
                    emoji = "🟢"
                
                st.markdown(
                    f"""
                    <div style='
                        background-color: {card_color};
                        border-left: 6px solid {border_color};
                        padding: 15px;
                        border-radius: 8px;
                        margin-bottom: 12px;
                    '>
                        <h4 style='margin-top:0;'>{emoji} {station['station_id']}</h4>
                        <p style='margin:4px 0;'><strong>Yağ:</strong> %{oil}</p>
                        <p style='margin:4px 0;'><strong>Akış:</strong> {flow} L/dk</p>
                        <p style='margin:4px 0; font-size:0.85em; color:#555;'>
                            Son Güncelleme: {station['last_updated'][:19]}
                        </p>
                    </div>
                    """,
                    unsafe_allow_html=True
                )
                
                # Yağ doygunluğu progress barı
                st.progress(min(oil / 100.0, 1.0), text=f"%{oil}")
                
except Exception as e:
    st.error(f"İstasyon verisi alınamadı: {e}")

st.markdown("---")

# ---------------------------------------------------------------------------
# Detaylı Veri Tablosu
# ---------------------------------------------------------------------------
st.subheader("📊 Son Veriler Özeti")

try:
    if stations:
        df = pd.DataFrame(stations)
        df = df[[
            "station_id",
            "latest_oil_saturation",
            "latest_water_flow_rate",
            "status",
            "last_updated"
        ]]
        df.columns = [
            "İstasyon",
            "Yağ Doygunluğu (%)",
            "Su Akış Hızı (L/dk)",
            "Durum",
            "Son Güncelleme"
        ]
        
        # Durum sütununu Türkçeleştir
        status_map = {
            "normal": "✅ Normal",
            "warning": "⚠️ Uyarı",
            "critical": "🔴 Kritik"
        }
        df["Durum"] = df["Durum"].map(status_map)
        
        st.dataframe(df, use_container_width=True, hide_index=True)
except Exception as e:
    st.warning(f"Tablo oluşturulamadı: {e}")

# ---------------------------------------------------------------------------
# Otomatik Yenileme
# ---------------------------------------------------------------------------
if auto_refresh:
    time.sleep(2)
    st.rerun()
