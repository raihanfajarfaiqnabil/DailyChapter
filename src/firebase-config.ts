// Konfigurasi web Firebase bersifat publik; keamanan data dijaga oleh Authentication dan database.rules.json.
export const firebaseConfig = {
  apiKey: 'AIzaSyCq2DWdK4M20KvZ-5m51nsrlVn5vi7_YUo',
  authDomain: 'evermoreproject23.firebaseapp.com',
  databaseURL: 'https://evermoreproject23-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'evermoreproject23',
  storageBucket: 'evermoreproject23.firebasestorage.app',
  messagingSenderId: '906519048038',
  appId: '1:906519048038:web:cdfd75b7335a09871a22a7',
};

/** Client ID web (publik) untuk login Google di APK. */
export const googleWebClientId = '906519048038-rjmn8tmsoqln4ornogsabvig3bn8l8kc.apps.googleusercontent.com';

/** Kunci publik Web Push (VAPID). */
export const vapidKey = 'BGVjBhEt4cddSHJFR9pK-9fDkMNmPCDXGdVu90wq9q80DajHEBdDuaDWAIjOHmTYsfyKoFfJzpRdLNeYTefrNDY';
