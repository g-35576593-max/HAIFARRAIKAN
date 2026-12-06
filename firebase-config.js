// Salin nilai dari Firebase Console > Project settings > Your apps > Web app (firebaseConfig).
// Konfigurasi web Firebase BUKAN rahsia. Keselamatan dikawal oleh firestore.rules.
// E-mel ini mesti sama dengan akaun pemilik di Authentication DAN dengan e-mel dalam firestore.rules.
const OWNER_EMAIL = "pemilik@majlis-haiqal-farhanah.com";

const FIREBASE_CONFIG = {
  apiKey: "ISI_API_KEY",
  authDomain: "ISI.firebaseapp.com",
  projectId: "ISI",
  storageBucket: "ISI.appspot.com",
  messagingSenderId: "ISI",
  appId: "ISI"
};
