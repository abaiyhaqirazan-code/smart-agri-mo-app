import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, ActivityIndicator, Dimensions, LogBox } from 'react-native';
import { useRouter, Redirect } from 'expo-router';
import { LineChart } from 'react-native-chart-kit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebase from 'firebase/app';
import 'firebase/database'; // Modul Database IoT
import 'firebase/auth';     // Modul Sesi Logout
import axios from 'axios';

// --- KONFIGURASI FIREBASE ASLI ---
const firebaseConfig = {
  apiKey: "AIzaSyDVgMY-JPzRfwPfPSMGtmJXDjw9jflysgY",
  authDomain: "iot-bayhaqi.firebaseapp.com",
  databaseURL: "https://iot-bayhaqi-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "iot-bayhaqi",
  storageBucket: "iot-bayhaqi.firebasestorage.app",
  messagingSenderId: "571918241775",
  appId: "1:571918241775:web:37d6de881bc8999e3b301a"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();

export default function App() {
  const router = useRouter();
  
  
  LogBox.ignoreAllLogs();

  // State Pengunci Keamanan Halaman (Auth Guard)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  // State Data Sensor Aktual Hardware IoT
  const [suhu, setSuhu] = useState<number>(0);
  const [kelembaban, setKelembaban] = useState<number>(0);
  const [moisture, setMoisture] = useState<number>(0);
  
  // State Buffer Data untuk Visualisasi Grafik Statistik Real-Time
  const [historySuhu, setHistorySuhu] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [historyHumi, setHistoryHumi] = useState<number[]>([0, 0, 0, 0, 0, 0]);

  // State Status Kerja dan Kontrol Aktuator Relay
  const [statusKipas, setStatusKipas] = useState('OFF');
  const [statusPompa, setStatusPompa] = useState('OFF');
  const [kontrolKipas, setKontrolKipas] = useState(false);
  const [kontrolPompa, setKontrolPompa] = useState(false);

  // State Cuaca dari OpenMeteo API (Axios)
  const [apiSuhu, setApiSuhu] = useState('--');
  const [apiHumid, setApiHumid] = useState('--');

  useEffect(() => {
    // 1. Cek Apakah User Sudah Melakukan Login Sebelumnya
    const checkLoginStatus = async () => {
      try {
        const session = await AsyncStorage.getItem('user_authenticated');
        if (session === 'true') {
          setIsLoggedIn(true);
        } else {
          setIsLoggedIn(false);
        }
      } catch (e) {
        setIsLoggedIn(false);
      }
    };
    checkLoginStatus();

    // 2. Sinkronisasi Data Sensor Real-time dari Firebase Database
    database.ref('/monitoring/suhu').on('value', snap => {
      const val = Number(snap.val()) || 0;
      setSuhu(val);
      setHistorySuhu(prev => [...prev.slice(1), val]);
    });
    
    database.ref('/monitoring/kelembaban').on('value', snap => {
      const val = Number(snap.val()) || 0;
      setKelembaban(val);
      setHistoryHumi(prev => [...prev.slice(1), val]);
    });

    database.ref('/monitoring/kelembaban_tanah').on('value', snap => {
      setMoisture(Number(snap.val()) || 0);
    });

    // 3. Sinkronisasi Logika Kontrol & Status Kerja Aktuator Relay Hardware
    database.ref('/status_aktuator/kipas_aktif').on('value', snap => setStatusKipas(snap.val() || 'OFF'));
    database.ref('/status_aktuator/pompa_aktif').on('value', snap => setStatusPompa(snap.val() || 'OFF'));
    database.ref('/kontrol/kipas').on('value', snap => setKontrolKipas(snap.val() || false));
    database.ref('/kontrol/pompa').on('value', snap => setKontrolPompa(snap.val() || false));

    // 4. Ambil Data Cuaca Pembanding di Surabaya Menggunakan Axios API
    axios.get(`https://api.open-meteo.com/v1/forecast?latitude=-7.2504&longitude=112.7688&current=temperature_2m,relative_humidity_2m&timezone=Asia%2FJakarta`)
      .then(res => {
        setApiSuhu(res.data.current.temperature_2m);
        setApiHumid(res.data.current.relative_humidity_2m);
      })
      .catch(err => console.log("Gagal memuat API Cuaca", err));
  }, []);

  // Fungsi Logout Resmi dan Bersih
  const handleLogout = async () => {
    try {
      await firebase.auth().signOut(); // Putus sesi di server Firebase Auth
      await AsyncStorage.removeItem('user_authenticated'); // Bersihkan penyimpanan lokal HP
      router.replace('/login'); // Kembalikan ke gerbang masuk login
    } catch (e) {
      console.log("Gagal logout", e);
    }
  };

  // Fungsi Kirim Data Toggle Aktuator ke Firebase Database
  const toggleKipas = () => database.ref('/kontrol/kipas').set(!kontrolKipas);
  const togglePompa = () => database.ref('/kontrol/pompa').set(!kontrolPompa);

  // Jika Status Pengecekan Login Masih Berproses (Loading Screen)
  if (isLoggedIn === null) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0b1329', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#38bdf8" />
      </View>
    );
  }

  // Proteksi Keamanan: Jika Terdeteksi Belum Login, Paksa Balik ke Halaman Login
  if (isLoggedIn === false) {
    return <Redirect href="/login" />;
  }

  // Hitung Nilai Lebar Tingkat Batas Batang Progress Maksimal 100%
  const barSuhu = Math.min(Math.max((suhu / 50) * 100, 5), 100);
  const barHumi = Math.min(Math.max((kelembaban / 100) * 100, 5), 100);
  const barTanah = Math.min(Math.max((moisture / 100) * 100, 5), 100);

  // Ambil Lebar Layar Perangkat Secara Dinamis
  const screenWidth = Dimensions.get('window').width;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 50 }}>
      {/* HEADER UTAMA */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Smart Agro Mobile</Text>
        <Text style={styles.headerSubtitle}>React Native Real-time Dashboard</Text>
      </View>

      {/* PANEL NAVIGASI ATAS */}
      <View style={styles.navRow}>
        <Pressable style={[styles.navBtn, { backgroundColor: '#38bdf8' }]} onPress={() => router.push('/logger')}>
          <Text style={[styles.navBtnText, { color: '#0b1329' }]}>📜 DATA LOGGER HISTORIS</Text>
        </Pressable>
        <Pressable style={[styles.navBtn, { backgroundColor: '#ef4444' }]} onPress={handleLogout}>
          <Text style={[styles.navBtnText, { color: '#fff' }]}>🚪 LOGOUT</Text>
        </Pressable>
      </View>

      {/* CARD OPEN-METEO WEATHER API */}
      <View style={styles.weatherCard}>
        <Text style={styles.weatherTitle}>☁️ CUACA LUAR (API AXIOS)</Text>
        <Text style={styles.weatherText}>Surabaya: {apiSuhu}°C | Kelembaban: {apiHumid}%</Text>
      </View>

      {/* BLOK CARD UTAMA SENSOR NILAI AKTUAL */}
      <View style={styles.sensorContainer}>
        <View style={[styles.sensorCard, { borderLeftColor: '#ef4444' }]}>
          <Text style={styles.sensorLabel}>Suhu Ruang</Text>
          <Text style={[styles.sensorValue, { color: '#ef4444' }]}>{suhu}°C</Text>
        </View>

        <View style={[styles.sensorCard, { borderLeftColor: '#06b6d4' }]}>
          <Text style={styles.sensorLabel}>Humi Udara</Text>
          <Text style={[styles.sensorValue, { color: '#06b6d4' }]}>{kelembaban}%</Text>
        </View>

        <View style={[styles.sensorCard, { borderLeftColor: '#a855f7' }]}>
          <Text style={styles.sensorLabel}>Humi Tanah</Text>
          <Text style={[styles.sensorValue, { color: '#a855f7' }]}>{moisture} ADC</Text>
        </View>
      </View>

      {/* PROGRESS BAR VISUAL LEVEL BAR */}
      <View style={styles.chartCard}>
        <Text style={styles.weatherTitle}>📊 VISUALISASI LEVEL DATA SENSOR</Text>
        
        <Text style={styles.barLabel}>Suhu Ruang ({suhu}°C)</Text>
        <View style={styles.barBackground}>
          <View style={[styles.barFill, { width: `${barSuhu}%`, backgroundColor: '#ef4444' }]} />
        </View>

        <Text style={styles.barLabel}>Kelembaban Udara ({kelembaban}%)</Text>
        <View style={styles.barBackground}>
          <View style={[styles.barFill, { width: `${barHumi}%`, backgroundColor: '#06b6d4' }]} />
        </View>

        <Text style={styles.barLabel}>Kelembaban Tanah ({moisture} ADC)</Text>
        <View style={styles.barBackground}>
          <View style={[styles.barFill, { width: `${barTanah}%`, backgroundColor: '#a855f7' }]} />
        </View>
      </View>

      {/* PANEL GRAFIK GARIS REALTIME DUA DENSOR */}
      <View style={styles.chartCard}>
        <Text style={styles.weatherTitle}>📈 GRAFIK STATISTIK REAL-TIME (SUHU & HUMIDITAS)</Text>
        <LineChart
          data={{
            labels: ["T-5", "T-4", "T-3", "T-2", "T-1", "Sekarang"],
            datasets: [
              { data: historySuhu, color: () => '#ef4444', strokeWidth: 3 },
              { data: historyHumi, color: () => '#06b6d4', strokeWidth: 3 }
            ],
            legend: ["Suhu (°C)", "Humi (%)"]
          }}
          width={screenWidth > 500 ? 460 : screenWidth - 50}
          height={220}
          chartConfig={{
            backgroundColor: "#1c2541",
            backgroundGradientFrom: "#1c2541",
            backgroundGradientTo: "#1c2541",
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
            style: { borderRadius: 12 },
            propsForDots: { r: "4", strokeWidth: "2", stroke: "#38bdf8" }
          }}
          bezier
          style={{ marginVertical: 10, borderRadius: 12 }}
        />
      </View>

      {/* PANEL TOGGLE CONTROL HARDWARE ACTUATOR */}
      <View style={styles.chartCard}>
        <Text style={styles.weatherTitle}>🎮 PANEL KONTROL AKTUATOR</Text>
        
        <View style={styles.controlRow}>
          <Text style={styles.controlName}>KIPAS ({statusKipas === 'ON' ? 'ON (Otomatis Panas)' : 'OFF'})</Text>
          <Pressable style={[styles.btn, kontrolKipas ? styles.btnOn : styles.btnOff]} onPress={toggleKipas}>
            <Text style={styles.btnText}>{kontrolKipas ? "AUTO / ON" : "MANUAL / OFF"}</Text>
          </Pressable>
        </View>

        <View style={styles.controlRow}>
          <Text style={styles.controlName}>POMPA ({statusPompa})</Text>
          <Pressable style={[styles.btn, kontrolPompa ? styles.btnOn : styles.btnOff]} onPress={togglePompa}>
            <Text style={styles.btnText}>{kontrolPompa ? "AUTO / ON" : "MANUAL / OFF"}</Text>
          </Pressable>
        </View>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1329', padding: 15 },
  header: { alignItems: 'center', marginVertical: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#38bdf8' },
  headerSubtitle: { fontSize: 12, color: '#64748b', marginTop: 4 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, gap: 10 },
  navBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center' },
  navBtnText: { fontWeight: 'bold', fontSize: 11 },
  weatherCard: { backgroundColor: '#1c2541', padding: 15, borderRadius: 12, marginBottom: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: '#38bdf8' },
  weatherTitle: { fontSize: 12, fontWeight: 'bold', color: '#38bdf8', marginBottom: 6 },
  weatherText: { color: '#f8fafc', fontSize: 13 },
  sensorContainer: { gap: 10, marginBottom: 15 },
  sensorCard: { backgroundColor: '#1c2541', padding: 12, borderRadius: 12, borderLeftWidth: 5 },
  sensorLabel: { color: '#94a3b8', fontSize: 13, fontWeight: '500' },
  sensorValue: { fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  chartCard: { backgroundColor: '#1c2541', padding: 15, borderRadius: 12, marginBottom: 15 },
  barLabel: { color: '#cbd5e1', fontSize: 11, marginTop: 10, marginBottom: 4 },
  barBackground: { height: 12, backgroundColor: '#111a36', borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 8 },
  controlName: { color: '#f8fafc', fontWeight: '600', fontSize: 12 },
  btn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 6, minWidth: 110, alignItems: 'center' },
  btnOn: { backgroundColor: '#10b981' },
  btnOff: { backgroundColor: '#475569' },
  btnText: { color: '#fff', fontSize: 11, fontWeight: '700' }
});