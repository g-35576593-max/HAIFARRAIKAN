[README.md](https://github.com/user-attachments/files/35929085/README.md)
# Galeri Perkahwinan Haiqal & Farhanah

Laman web (HTML, CSS, JS) untuk mengumpul gambar dan ucapan tetamu. Hiasan botani gaya lukisan cat air dengan bingkai emas, dalam warna cream, maroon, hijau dan putih.

- **Tetamu**: imbas QR, ambil gambar, tulis nama dan ucapan ringkas, hantar.
- **Pemilik majlis**: log masuk dengan kata laluan, lihat semua gambar, baca ucapan, muat turun (satu gambar, semua dalam ZIP, atau ucapan `.txt`) dan padam.

Semua data disimpan dalam **Cloud Firestore**. Tidak perlu Firebase Storage atau tetapan CORS. Gambar dimampatkan sehingga 1600px supaya muat dalam had 1 MB satu dokumen.

## Fail
`index.html`, `style.css`, `app.js` (laman) · `firebase-config.js` (edit fail ini) · `firestore.rules` (peraturan keselamatan) · `firebase.json`, `.firebaserc` (untuk Firebase CLI) · `.github/workflows/pages.yml` (GitHub Pages)

## Pemasangan
1. Buat projek di [console.firebase.google.com](https://console.firebase.google.com), tambah **Web app**, salin `firebaseConfig` ke `firebase-config.js`.
2. **Authentication > Sign-in method**: aktifkan *Email/Password*.
3. **Authentication > Users > Add user**: e-mel sama seperti `OWNER_EMAIL` dan kata laluan pemilik (contoh: `Asdf0123`).
4. **Authentication > Settings > User actions**: nyahtandakan *Enable create (sign-up)* supaya tiada orang lain boleh mendaftar akaun.
5. **Firestore Database > Create database**, kemudian tab **Rules**: tampal isi `firestore.rules` dan tekan *Publish*. Jika anda menukar `OWNER_EMAIL`, tukar e-mel dalam `firestore.rules` juga.
6. **Authentication > Settings > Authorized domains**: tambah domain laman anda (contoh `USERNAME.github.io`).
7. Push ke GitHub, *Settings > Pages > Source: GitHub Actions*. Atau gunakan `firebase deploy` (Firebase Hosting).
8. Jana kod QR kepada pautan laman.

Uji di komputer sendiri: `python3 -m http.server 8000` kemudian buka `http://localhost:8000` (tambah `localhost` dalam Authorized domains jika perlu).

## Jika pemilik tidak boleh mengakses gambar
| Mesej | Punca |
|---|---|
| Kata laluan salah / akaun belum dicipta | Langkah 3: e-mel pengguna mesti sama dengan `OWNER_EMAIL` |
| Email/Password belum diaktifkan | Langkah 2 |
| Domain belum ditambah | Langkah 6 |
| Akses ditolak | Langkah 5: rules belum diterbitkan, atau e-mel dalam rules tidak sama |
| Tetamu tidak boleh hantar | `firebase-config.js` belum diisi, atau rules belum diterbitkan |

## Keselamatan
- Kata laluan pemilik tidak ada dalam kod. Firebase Authentication menyemaknya.
- Rules membenarkan sesiapa menghantar, tetapi hanya akaun dengan e-mel pemilik boleh membaca atau memadam.
- Konfigurasi web Firebase memang awam. Jangan commit kunci service account.
- Tukar kata laluan pemilik selepas majlis. Semak had percuma Firestore (storan dan bacaan harian) di tapak Firebase.
