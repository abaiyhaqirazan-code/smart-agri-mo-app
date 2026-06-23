import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebase from 'firebase/app';
import 'firebase/auth'; 
import axios from 'axios'; 

// --- KONFIGURASI FIREBASE ASLI ANDA ---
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

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(''); // State Tambahan untuk Input Nama
  const [loading, setLoading] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false); 
  const [errorMessage, setErrorMessage] = useState('');       
  const [successMessage, setSuccessMessage] = useState(''); // State Informasi Berhasil (Teks Hijau)

  // --- STATE OTP EMAILJS ---
  const [isOtpSent, setIsOtpSent] = useState(false);          
  const [generatedOtp, setGeneratedOtp] = useState('');        
  const [inputOtp, setInputOtp] = useState('');                

  // Fungsi pengiriman Email via EmailJS
  const sendOtpViaEmailJS = async (targetEmail: string, otpCode: string) => {
    const serviceId = "service_1rmkh39"; 
    const templateId = "template_gwfz811";
    const publicKey = "UrF_exGpMJ4otDoXm";

    const data = {
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: {
        to_email: targetEmail,
        otp_code: otpCode,
      }
    };

    try {
      await axios.post('https://api.emailjs.com/api/v1.0/email/send', data);
      return true;
    } catch (error) {
      console.log("EmailJS Error:", error);
      return false;
    }
  };

  // Pemicu Pengiriman / Pembuatan OTP Pertama kali & Kirim Ulang OTP
  const triggerOtpDelivery = async () => {
    if (!email || !password || (isRegisterMode && !fullName)) {
      setErrorMessage("Semua data input wajib diisi!");
      return;
    }
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const randomOtp = Math.floor(1000 + Math.random() * 9000).toString(); 
    const emailSent = await sendOtpViaEmailJS(email, randomOtp);

    setLoading(false);
    if (emailSent) {
      setGeneratedOtp(randomOtp);
      setIsOtpSent(true);
      setSuccessMessage("Kode OTP berhasil dikirim! Silakan periksa kotak masuk email Anda.");
    } else {
      setErrorMessage("Gagal mengirim OTP. Periksa kembali akun EmailJS Anda.");
    }
  };

  const handleAuthSubmit = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (isRegisterMode) {
      if (!isOtpSent) {
        await triggerOtpDelivery();
      } else {
        // Proses Verifikasi OTP & Buat Akun
        if (inputOtp !== generatedOtp) {
          setErrorMessage("Kode OTP salah! Harap periksa kembali.");
          return;
        }

        setLoading(true);
        try {
          const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
          if (userCredential.user) {
            Alert.alert("Sukses 🎉", "Akun berhasil didaftarkan! Silakan masuk.");
            resetAllStates();
          }
        } catch (error: any) {
          if (error.code === 'auth/email-already-in-use') {
            setErrorMessage("Gagal membuat akun di Firebase: The email address is already in use by another account.");
          } else if (error.code === 'auth/weak-password') {
            setErrorMessage("Password minimal harus 6 karakter!");
          } else {
            setErrorMessage("Gagal mendaftar. Terjadi kesalahan Firebase Auth.");
          }
        } finally {
          setLoading(false);
        }
      }
    } else {
      // Jalur Login Utama (.html matching style)
      if (!email || !password) {
        setErrorMessage("Email dan Password tidak boleh kosong!");
        return;
      }
      setLoading(true);
      try {
        const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
        if (userCredential.user) {
          await AsyncStorage.setItem('user_authenticated', 'true');
          router.replace('/');
        }
      } catch (error: any) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
          setErrorMessage("Akun tidak terdeteksi, harap periksa kembali");
        } else {
          setErrorMessage("Gagal masuk. Format email salah atau jaringan terputus.");
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const resetAllStates = () => {
    setIsRegisterMode(!isRegisterMode);
    setIsOtpSent(false);
    setErrorMessage('');
    setSuccessMessage('');
    setGeneratedOtp('');
    setInputOtp('');
    setFullName('');
    setPassword('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.loginBox}>
        
        {/* HEADER TAMPILAN */}
        <Text style={styles.logo}>{isRegisterMode ? "Daftar menggunakan Email Resmi" : "🔒 Smart Agro"}</Text>
        <Text style={styles.subtitle}>
          {isRegisterMode ? "Isi form di bawah untuk membuat kredensial akses baru" : "Sign in to monitor your IoT Node"}
        </Text>

        {/* INPUT FIELD NAMA (Hanya Muncul di Tampilan Register) */}
        {isRegisterMode && (
          <TextInput
            style={[styles.input, isOtpSent && styles.disabledInput]}
            placeholder="👤  Nama Lengkap"
            placeholderTextColor="#94a3b8"
            value={fullName}
            onChangeText={(txt) => setFullName(txt)}
            editable={!isOtpSent}
          />
        )}

        <TextInput
          style={[styles.input, isOtpSent && styles.disabledInput]}
          placeholder="✉️  Email Address"
          placeholderTextColor="#94a3b8"
          value={email}
          onChangeText={(txt) => setEmail(txt)}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!isOtpSent}
        />

        <TextInput
          style={[styles.input, isOtpSent && styles.disabledInput]}
          placeholder="🔒  Password"
          placeholderTextColor="#94a3b8"
          secureTextEntry
          value={password}
          onChangeText={(txt) => setPassword(txt)}
          editable={!isOtpSent}
        />

        {/* ALUR KETIKA OTP SUDAH TERKIRIM (TAMPILAN REGISTER KEDUA) */}
        {isRegisterMode && isOtpSent && (
          <View style={{ width: '100%', alignItems: 'center' }}>
            <Text style={styles.instructionText}>
              Masukkan 4 digit kode OTP yang dikirim ke email Anda:
            </Text>
            <TextInput
              style={styles.otpInput}
              placeholder="🔑  _ _ _ _"
              placeholderTextColor="#94a3b8"
              value={inputOtp}
              onChangeText={(txt) => setInputOtp(txt)}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
        )}

        {/* TAMPILAN DUSTA ERROR / SUKSES DI BAWAH INPUT */}
        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
        {successMessage ? <Text style={styles.successText}>{successMessage}</Text> : null}

        {/* TOMBOL AKSI UTAMA */}
        <Pressable 
          style={[styles.button, isRegisterMode && isOtpSent && styles.btnVerifySuccess]} 
          onPress={handleAuthSubmit} 
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={[styles.buttonText, isRegisterMode && isOtpSent && { color: '#ffffff' }]}>
              {isRegisterMode 
                ? (isOtpSent ? "Verifikasi & Buat Akun" : "Kirim Kode OTP") 
                : "LOGIN"}
            </Text>
          )}
        </Pressable>

        {/* TOMBOL RE-SEND OTP (Hanya Tampil saat Mode Register & OTP Sudah Terkirim) */}
        {isRegisterMode && isOtpSent && (
          <Pressable style={styles.resendBtn} onPress={triggerOtpDelivery} disabled={loading}>
            <Text style={styles.resendBtnText}>Kirim Ulang OTP</Text>
          </Pressable>
        )}

        {/* LINK NAVIGASI BAWAH */}
        <Pressable style={styles.switchLink} onPress={resetAllStates}>
          <Text style={styles.switchText}>
            {isRegisterMode ? "Sudah punya akun? Login di sini" : "Belum punya akun? Daftar Sekarang"}
          </Text>
        </Pressable>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1329', justifyContent: 'center', alignItems: 'center', padding: 20 },
  loginBox: { width: '100%', maxWidth: 420, backgroundColor: '#1c2541', padding: 30, borderRadius: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 5, elevation: 6 },
  logo: { fontSize: 22, fontWeight: 'bold', color: '#38bdf8', marginBottom: 6, textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#94a3b8', marginBottom: 25, textAlign: 'center' },
  input: { width: '100%', backgroundColor: '#0b1329', color: '#f8fafc', padding: 15, borderRadius: 10, marginBottom: 16, fontSize: 14, borderWidth: 1, borderColor: '#334155' },
  disabledInput: { backgroundColor: '#1e293b', color: '#64748b', borderColor: '#1e293b' },
  instructionText: { color: '#94a3b8', fontSize: 13, textAlign: 'center', marginTop: 10, marginBottom: 12 },
  otpInput: { width: '100%', backgroundColor: '#0b1329', color: '#10b981', padding: 15, borderRadius: 10, marginBottom: 16, fontSize: 18, fontWeight: 'bold', textAlign: 'center', borderWidth: 1.5, borderColor: '#10b981', letterSpacing: 4 },
  errorText: { color: '#f87171', fontSize: 13, fontWeight: '500', textAlign: 'center', marginBottom: 15, paddingHorizontal: 4 },
  successText: { color: '#34d399', fontSize: 13, fontWeight: '500', textAlign: 'center', marginBottom: 15, paddingHorizontal: 4 },
  button: { width: '100%', backgroundColor: '#38bdf8', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 5, shadowColor: '#38bdf8', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2 },
  btnVerifySuccess: { backgroundColor: '#10b981', shadowColor: '#10b981' }, // Tombol Hijau Verifikasi
  buttonText: { color: '#0b1329', fontWeight: 'bold', fontSize: 15, letterSpacing: 0.5 },
  resendBtn: { marginTop: 12, padding: 8 },
  resendBtnText: { color: '#38bdf8', fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  switchLink: { marginTop: 22, padding: 5 },
  switchText: { color: '#94a3b8', fontSize: 13, textDecorationLine: 'underline' }
});