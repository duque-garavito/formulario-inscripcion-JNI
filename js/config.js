// /js/config.js
// Importamos las funciones necesarias del SDK modular de Firebase (usando módulos ES desde CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, get, child, push } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// =========================================================================
// IMPORTANTE: CONFIGURACIÓN DE FIREBASE
// Asegúrate de reemplazar 'tu-proyecto-firebase' con el ID de tu proyecto.
// Esta URL se encuentra en la consola de Firebase, en "Realtime Database".
// =========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyBUJifZKrdL7xsNSqPshFbJCNEtx90Fib4",
  authDomain: "formjni-92b13.firebaseapp.com",
  projectId: "formjni-92b13",
  storageBucket: "formjni-92b13.firebasestorage.app",
  messagingSenderId: "783967168847",
  appId: "1:783967168847:web:8a0f14c437730a0dc2bd3a",
  databaseURL: "https://formjni-92b13-default-rtdb.firebaseio.com" // Añadido automáticamente para Realtime Database
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { db, ref, set, get, child, push };
