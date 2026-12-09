/* firebase.js — shared Firebase setup (used by the book page and the submit page). */
const firebaseConfig = {
  apiKey: "AIzaSyC9Nc6_cZXAmTSOz5wbpe2GMIpXiat5pcw",
  authDomain: "iml300-p3-userdata.firebaseapp.com",
  projectId: "iml300-p3-userdata",
  storageBucket: "iml300-p3-userdata.firebasestorage.app",
  messagingSenderId: "478289041693",
  databaseURL: "https://iml300-p3-userdata-default-rtdb.firebaseio.com",
  appId: "1:478289041693:web:62cdb8af96ce31fca669f4"
};

var db = null;
try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.database();
} catch (err) {
  console.warn("Firebase unavailable:", err);
}
