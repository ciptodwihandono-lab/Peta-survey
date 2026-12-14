# Memperbarui daftar nama tempat (data-nama/)

1. Unduh ID.zip dari https://download.geonames.org/export/dump/ID.zip dan ekstrak.
2. `node unduh-big.js <folder-big>`, lalu `node unduh-sisa.js <folder-big>` untuk dua lapisan gasetir.
3. `node bangun.js <folder-big> <ID.txt> <keluaran> <versi-baru>`
4. Salin keluaran ke data-nama/ di Peta Survei dan Survei KEHATI, lalu terbitkan.

Versi harus baru supaya HP mengunduh ulang.