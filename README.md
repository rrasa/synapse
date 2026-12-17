# SYNAPSE · Inside Artificial Intelligence

[**Buka SYNAPSE**](https://synapse-virid-one.vercel.app/) · Bisa dicoba tanpa login

Gambar satu angka, putar visualisasi jaringan saraf, atau latih model pada dataset buatanmu. Bandingkan regresi logistik, MLP dan KNN dengan data uji yang sama.

![Lab Angka SYNAPSE](preview.jpg)

## Menjalankan proyek

Buka lab melalui server statis dari folder ini. Model, ikon, dan font sudah tersedia secara lokal.

    python -m http.server 3520 --bind 127.0.0.1

Buka http://127.0.0.1:3520/ di browser. Tidak perlu menginstal pustaka Python untuk menjalankan web.

## Eksperimen

- Lab Angka memproses coretan secara lokal. Gambar dipusatkan berdasarkan massa piksel dan diskalakan ke area 20 × 20 dalam kanvas 28 × 28. MLP 784 → 64 → 32 → 10 memakai ReLU dan softmax. Skor bukan jaminan kebenaran. Gambar kosong tidak dinilai.
- Jaringan 3D menggunakan proyeksi perspektif di Canvas. Setiap titik input merangkum maksimum blok 4 × 2. Kecerahan dua lapisan tersembunyi dinormalisasi per lapisan. Garis merupakan ilustrasi aliran yang disederhanakan. Klik dua kali untuk mengatur ulang orientasi.
- Playground melatih MLP 2 → 12 → 1 dengan tanh, sigmoid dan binary cross entropy. Data tersimpan sementara selama halaman terbuka. Satu epoch memakai seluruh titik.
- Bandingkan memakai data yang sama dengan pemisahan terstratifikasi sekitar 80/20 dan seed tetap. Regresi logistik dan MLP dilatih ulang 400 epoch memakai learning rate pilihan. KNN memakai jarak Euclidean dan tiga tetangga. Evaluasi ini hanya demonstrasi pada satu pembagian.

## Pelatihan ulang opsional

Gunakan Python 3.13 dan lingkungan virtual tersendiri.

    python -m pip install -r requirements.txt
    python train.py

Script mengganti mnist.bin dan metrics.json. Bobot berupa float32 little endian, masing-masing matriks disusul bias. Sumber data MNIST karya LeCun, Cortes dan Burges melalui [mlxtend](https://rasbt.github.io/mlxtend/user_guide/data/mnist_data/). Dataset berisi 5.000 gambar. Pembagian dilakukan sebelum augmentasi. Pelatihan dibatasi 32 epoch dan belum mencapai kriteria konvergensi scikit-learn. Versi ini mengenali 954 dari 1.000 gambar uji. Hasil pada tulisan dengan mouse atau layar sentuh dapat berbeda.

Ikon Lucide, font Inter dan Space Grotesk disertai lisensi masing-masing.

