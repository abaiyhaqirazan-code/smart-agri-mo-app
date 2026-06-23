import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, Pressable } from 'react-native';
import firebase from 'firebase/app';
import 'firebase/database';
import { useRouter } from 'expo-router';

interface LogItem {
  id: string;
  waktu: string;
  suhu: number;
  kelembaban: number;
  tanah: number;
}

export default function DataLoggerScreen() {
  const router = useRouter();
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Referensi ke path Firebase datalogger Anda
    const loggerRef = firebase.database().ref('/datalogger');
    
    // Mengambil 20 data aktivitas terakhir secara realtime
    loggerRef.limitToLast(20).on('value', (snap) => {
      const data = snap.val();
      const tempLogs: LogItem[] = [];
      if (data) {
        Object.keys(data).forEach((key) => {
          tempLogs.push({
            id: key,
            waktu: data[key].waktu || '---',
            suhu: data[key].suhu || 0,
            kelembaban: data[key].kelembaban || 0,
            tanah: data[key].kelembaban_tanah || 0,
          });
        });
        // Balik urutan list agar data yang paling baru masuk muncul di paling atas
        setLogs(tempLogs.reverse());
      }
      setLoading(false);
    });

    return () => loggerRef.off();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📜 Data Logger Historis</Text>
      <Text style={styles.subtitle}>Menampilkan 20 riwayat aktivitas sensor terakhir</Text>

      {/* Tombol Navigasi Kembali ke Dashboard Utama */}
      <Pressable 
        style={{ backgroundColor: '#475569', padding: 10, borderRadius: 8, marginBottom: 15, alignItems: 'center' }} 
        onPress={() => router.replace('/')}
      >
        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>⬅️ KEMBALI KE DASHBOARD</Text>
      </Pressable>

      {/* Header Komponen Tabel */}
      <View style={styles.tableHeader}>
        <Text style={[styles.headerCell, { flex: 1.5 }]}>Waktu</Text>
        <Text style={styles.headerCell}>Suhu</Text>
        <Text style={styles.headerCell}>Hum Udara</Text>
        <Text style={styles.headerCell}>Hum Tanah</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#38bdf8" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.tableRow}>
              <Text style={[styles.cell, { flex: 1.5 }]}>{item.waktu}</Text>
              <Text style={styles.cell}>{item.suhu}°C</Text>
              <Text style={styles.cell}>{item.kelembaban}%</Text>
              <Text style={styles.cell}>{item.tanah} ADC</Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={{ color: '#64748b', textAlign: 'center', marginTop: 30 }}>Belum ada data log tersimpan.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1329', padding: 20 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#38bdf8', marginBottom: 2 },
  subtitle: { fontSize: 11, color: '#64748b', marginBottom: 20 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#1c2541', padding: 12, borderRadius: 8, marginBottom: 5 },
  headerCell: { color: '#38bdf8', fontWeight: 'bold', fontSize: 12, flex: 1, textAlign: 'center' },
  tableRow: { flexDirection: 'row', backgroundColor: '#111a36', padding: 12, borderRadius: 8, marginVertical: 4, alignItems: 'center' },
  cell: { color: '#f8fafc', fontSize: 12, flex: 1, textAlign: 'center' },
});