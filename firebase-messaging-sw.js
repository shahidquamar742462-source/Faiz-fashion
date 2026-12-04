importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Aapka Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCBLRe3QajETrVTuK-ljrOVndJO9ndZiuU",
  authDomain: "faiz-fashion.firebaseapp.com",
  projectId: "faiz-fashion",
  storageBucket: "faiz-fashion.firebasestorage.app",
  messagingSenderId: "188226858699",
  appId: "1:188226858699:web:328e68db2b95b366a1f54e"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Jab notification aaye tab kya kare
messaging.onBackgroundMessage((payload) => {
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: './logo-192.png'
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});
