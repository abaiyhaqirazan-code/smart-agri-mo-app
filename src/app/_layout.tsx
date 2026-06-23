import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack 
      screenOptions={{ 
        headerShown: false, // 
      }}
    >
      {/* 1. Halaman Login dijadikan sebagai pintu utama */}
      <Stack.Screen name="login" options={{ title: 'Login' }} />
      
      {/* 2. Halaman Dashboard Utama */}
      <Stack.Screen name="index" options={{ title: 'Dashboard' }} />
      
      {/* 3. Halaman Data Logger */}
      <Stack.Screen name="logger" options={{ title: 'Data Logger' }} />
    </Stack>
  );
}