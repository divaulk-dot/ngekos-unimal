// ==========================================
// 1. DATABASE KOS
// ==========================================
const defaultKos = [
    { id: 13, nama: "Kost Putri Ayana", lokasi: "Reuleut Tim., Aceh Utara", harga: 2500000, rating: 4.5, tipe: "Putri", gambar: "assets/img/ayana1.jpg", wa: "6285217586400", lat: 5.2371, lng: 96.9894 },
    { id: 14, nama: "Kost Putri Kak Ja", lokasi: "Reuleut, Aceh Utara", harga: 2800000, rating: 4.3, tipe: "Putri", gambar: "", wa: "6285380818666", lat: 5.2450, lng: 96.9920 },
    { id: 15, nama: "Azka Kost", lokasi: "Reuleut, Aceh Utara", harga: 3500000, rating: 4.4, tipe: "Putra", gambar: "", wa: "6281396844744", lat: 5.2465, lng: 96.9885 },
    { id: 18, nama: "Kos Putra Al Fazza", lokasi: "Muara Satu, Lhokseumawe", harga: 3000000, rating: 4.5, tipe: "Putra", gambar: "", wa: "6282386239790", lat: 5.209159, lng: 97.069915 },
    { id: 19, nama: "Kos Bukit Indah 2", lokasi: "Bukit Indah, Lhokseumawe", harga: 3000000, rating: 4.0, tipe: "Putri", gambar: "", wa: "6281234567890", lat: 5.207798, lng: 97.069540 }
];

// Cegah teks input pengguna dibaca sebagai HTML
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FOTO_DEFAULT = 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?q=80&w=800&auto=format&fit=crop';

const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka);

function getDataKos() {
    let data = localStorage.getItem('ngekos_data');
    if (!data || JSON.parse(data).length === 0) {
        localStorage.setItem('ngekos_data', JSON.stringify(defaultKos));
        return defaultKos;
    }
    // Data lama di browser ikut memakai koordinat terbaru dari defaultKos
    const hasil = JSON.parse(data);
    hasil.forEach(kos => {
        const asli = defaultKos.find(d => d.id === kos.id);
        if (asli) {
            kos.lat = asli.lat;
            kos.lng = asli.lng;
        }
    });
    localStorage.setItem('ngekos_data', JSON.stringify(hasil));
    return hasil;
}

// ==========================================
// 2. RENDER CARD KOS
// ==========================================
function renderKos(data) {
    const container = document.getElementById('kos-container');
    if (!container) return;

    container.innerHTML = '';

    if (data.length === 0) {
        container.innerHTML = `<p style="text-align: center; width: 100%; padding: 40px; color: #64748B;">Kos tidak ditemukan. Coba kata kunci lain.</p>`;
        return;
    }

    data.forEach((kos) => {
        const foto = kos.gambar || FOTO_DEFAULT;
        container.innerHTML += `
            <div class="card-premium" onclick="window.location.href='detail.html?id=${encodeURIComponent(kos.id)}'">
                <div class="card-img">
                    <img src="${esc(foto)}" alt="${esc(kos.nama)}" onerror="this.onerror=null; this.src=FOTO_DEFAULT;">
                    <span class="tag-badge">${esc(kos.lokasi.split(',')[0])}</span>
                    <span class="tag-type">${esc(kos.tipe)}</span>
                </div>
                <div class="card-body">
                    <h3 class="card-title">${esc(kos.nama)}</h3>
                    <p class="card-loc"><i class="fa-solid fa-location-dot"></i> ${esc(kos.lokasi)}</p>
                    <div class="card-footer">
                        <div class="price-val">${formatRupiah(kos.harga)} <span>/semester</span></div>
                        <div class="rating"><i class="fa-solid fa-star"></i> ${esc(kos.rating)}</div>
                    </div>
                </div>
            </div>
        `;
    });
}

// ==========================================
// 3. FUNGSI PENCARIAN (GLOBAL)
// ==========================================
window.cariKos = function() {
    const inputCari = document.getElementById('search-input');
    if (!inputCari) return;

    const q = inputCari.value.toLowerCase();
    const allData = getDataKos();
    const filtered = allData.filter(k => k.nama.toLowerCase().includes(q) || k.lokasi.toLowerCase().includes(q));

    renderKos(filtered);
    const rekomendasiEl = document.getElementById('rekomendasi');
    if (rekomendasiEl) rekomendasiEl.scrollIntoView({ behavior: 'smooth' });
};

window.handleEnter = function(e) {
    if (e.key === 'Enter') cariKos();
};

window.filterArea = function(areaName) {
    const input = document.getElementById('search-input');
    if (input) {
        input.value = areaName;
        const filtered = areaName === ''
            ? getDataKos()
            : getDataKos().filter(k => k.lokasi.toLowerCase().includes(areaName.toLowerCase()));
        renderKos(filtered);
        const rekomendasiEl = document.getElementById('rekomendasi');
        if (rekomendasiEl) rekomendasiEl.scrollIntoView({ behavior: 'smooth' });
    }
};

// ==========================================
// 4. FUNGSI PETA (LEAFLET + OSM)
// ==========================================
let homeMapInstance = null;
let detailMapInstance = null;

function buatTileLayer(map) {
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
    });

    layer.on('tileerror', () => {
        if (window.location.protocol === 'file:') {
            console.warn('Peta dibuka lewat file://. Jalankan lewat lokal server (seperti Live Server atau http://localhost) agar tile OpenStreetMap dimuat normal.');
        }
    });

    return layer.addTo(map);
}

function initMap() {
    const mapEl = document.getElementById('map-home');
    if (!mapEl) return;

    if (typeof L === 'undefined') {
        console.error("Leaflet gagal dimuat.");
        mapEl.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;min-height:320px;color:#64748B;background:#F8FAFC;border-radius:12px;">Peta tidak dapat dimuat (Cek koneksi internet atau tag script Leaflet).</div>`;
        return;
    }

    if (homeMapInstance) {
        homeMapInstance.remove();
        homeMapInstance = null;
    }
    mapEl.innerHTML = '';

    const dataKos = getDataKos().filter(
        k => k.lat != null && k.lng != null && !Number.isNaN(Number(k.lat)) && !Number.isNaN(Number(k.lng))
    );
    const defaultCenter = [5.215, 97.040];

    homeMapInstance = L.map('map-home', {
        scrollWheelZoom: false
    }).setView(defaultCenter, 12);

    buatTileLayer(homeMapInstance);

    const bounds = [];

    dataKos.forEach((kos) => {
        const lat = Number(kos.lat);
        const lng = Number(kos.lng);
        bounds.push([lat, lng]);

        const marker = L.circleMarker([lat, lng], {
            radius: 8,
            fillColor: kos.tipe === 'Putri' ? '#EC4899' : '#2563EB',
            color: '#FFFFFF',
            weight: 2,
            opacity: 1,
            fillOpacity: 0.9
        }).addTo(homeMapInstance);

        marker.bindPopup(`
            <div style="min-width:170px;line-height:1.45;">
                <strong>${esc(kos.nama)}</strong><br>
                <span style="font-size:12px;color:#475569;">${esc(kos.lokasi)}</span><br>
                <span style="font-size:12px;font-weight:600;color:#1D4ED8;">${formatRupiah(kos.harga)} / semester</span><br>
                <a href="detail.html?id=${encodeURIComponent(kos.id)}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:600;color:#2563EB;">Lihat Detail &rarr;</a>
            </div>
        `);
    });

    if (bounds.length > 1) {
        homeMapInstance.fitBounds(bounds, { padding: [35, 35], maxZoom: 14 });
    } else if (bounds.length === 1) {
        homeMapInstance.setView(bounds[0], 14);
    }

    setTimeout(() => {
        if (homeMapInstance) homeMapInstance.invalidateSize();
    }, 200);
}

function renderDetailMap(kos) {
    const mapDetailEl = document.getElementById('map-detail');
    if (!mapDetailEl || typeof L === 'undefined') return;

    const lat = Number(kos.lat);
    const lng = Number(kos.lng);
    if (kos.lat == null || kos.lng == null || Number.isNaN(lat) || Number.isNaN(lng)) return;

    if (detailMapInstance) {
        detailMapInstance.remove();
        detailMapInstance = null;
    }
    mapDetailEl.innerHTML = '';

    detailMapInstance = L.map('map-detail').setView([lat, lng], 15);
    buatTileLayer(detailMapInstance);

    L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: '#2563EB',
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9
    })
        .addTo(detailMapInstance)
        .bindPopup(`<strong>${esc(kos.nama)}</strong><br>${esc(kos.lokasi)}`)
        .openPopup();

    setTimeout(() => {
        if (detailMapInstance) detailMapInstance.invalidateSize();
    }, 200);
}

// ==========================================
// 5. FUNGSI FAQ
// ==========================================
window.toggleFAQ = function(header) {
    const item = header.parentElement;
    const isActive = item.classList.contains('active');
    document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('active');
        i.querySelector('.faq-body').style.maxHeight = null;
    });
    if (!isActive) {
        item.classList.add('active');
        const body = item.querySelector('.faq-body');
        body.style.maxHeight = (body.scrollHeight + 24) + "px";
    }
};

// ==========================================
// 6. HALAMAN DETAIL & NAVBAR
// ==========================================
function getUser() {
    return JSON.parse(localStorage.getItem('ngekos_user'));
}

function updateNavbar() {
    const btn = document.querySelector('.navbar a.btn-login');
    const user = getUser();
    if (!btn || !user) return;
    if (user.role === 'owner') {
        btn.href = 'dashboard.html';
        btn.textContent = 'Dashboard';
    } else if (user.role === 'user') {
        btn.href = 'profile.html';
        btn.textContent = 'Profil Saya';
    }
}

function renderDetail() {
    const box = document.getElementById('detail-container');
    if (!box) return;

    const id = Number(new URLSearchParams(window.location.search).get('id'));
    const kos = getDataKos().find(k => k.id === id);
    if (!kos) {
        box.innerHTML = `<div class="detail"><h2>Kos tidak ditemukan</h2><p><a href="index.html">&larr; Kembali ke beranda</a></p></div>`;
        return;
    }

    let wa = String(kos.wa).replace(/\D/g, '');
    if (wa.startsWith('0')) wa = '62' + wa.slice(1);
    const adaPeta = kos.lat != null && kos.lng != null;

    box.innerHTML = `
        <div class="detail">
            <img class="detail-img" src="${esc(kos.gambar || FOTO_DEFAULT)}" alt="${esc(kos.nama)}" onerror="this.onerror=null; this.src=FOTO_DEFAULT;">
            <h1>${esc(kos.nama)}</h1>
            <p><i class="fa-solid fa-location-dot"></i> ${esc(kos.lokasi)}</p>
            <p>Kos ${esc(kos.tipe)} &middot; <i class="fa-solid fa-star"></i> ${esc(kos.rating)}</p>
            ${kos.fasilitas ? `<p>Fasilitas: ${esc(kos.fasilitas)}</p>` : ''}
            <p class="price-val">${formatRupiah(kos.harga)} <span>/semester</span></p>
            <div class="calc-box">
                <label for="calc-semester">Lama sewa (semester)</label>
                <input type="number" id="calc-semester" min="1" step="1" value="1">
                <div class="calc-result" id="calc-result"></div>
            </div>
            <a class="btn-login" id="btn-booking" target="_blank" rel="noopener">Booking via WhatsApp</a>
            ${adaPeta ? '<div id="map-detail"></div>' : ''}
        </div>`;

    const input = document.getElementById('calc-semester');
    const btn = document.getElementById('btn-booking');
    const jumlah = () => Math.max(1, Math.floor(Number(input.value)) || 1);
    const hitung = () => {
        const total = kos.harga * jumlah();
        document.getElementById('calc-result').textContent = 'Total: ' + formatRupiah(total);
        const pesan = `Halo, saya ingin booking ${kos.nama} selama ${jumlah()} semester (total ${formatRupiah(total)}).`;
        btn.href = `https://wa.me/${wa}?text=${encodeURIComponent(pesan)}`;
    };
    input.addEventListener('input', hitung);
    hitung();

    btn.addEventListener('click', () => {
        const user = getUser();
        if (!user || user.role !== 'user') return;
        const bookings = JSON.parse(localStorage.getItem('ngekos_bookings')) || [];
        bookings.push({
            kosId: kos.id,
            nama: kos.nama,
            harga: kos.harga * jumlah(),
            tanggal: new Date().toLocaleDateString('id-ID'),
            email: user.email
        });
        localStorage.setItem('ngekos_bookings', JSON.stringify(bookings));
    });

    if (adaPeta) {
        renderDetailMap(kos);
    }
}

// ==========================================
// 7. JALANKAN SAAT DIMUAT
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    updateNavbar();
    renderDetail();
    if (document.getElementById('kos-container')) {
        renderKos(getDataKos());
        initMap();
    }
});

window.addEventListener('resize', () => {
    if (homeMapInstance) homeMapInstance.invalidateSize();
    if (detailMapInstance) detailMapInstance.invalidateSize();
});
