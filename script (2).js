// ==========================================================
// DATA (disimpan sementara di memori / array JS)
// Catatan: data akan reset jika halaman di-refresh, karena
// tidak memakai localStorage/database. Untuk penyimpanan
// permanen, hubungkan ke backend (Node/Express + MySQL) atau
// tambahkan localStorage saat dijalankan di luar preview ini.
// ==========================================================
let events = [
  {
    id: 1,
    nama_event: "Tabligh Akbar Ramadhan 1447 H",
    kategori: "Keagamaan",
    tanggal: "2026-08-15",
    lokasi: "Masjid Kampus UIR",
    penanggung_jawab: "Ust. Ahmad Fauzi",
    kuota: 500,
    status: "Akan Datang",
    deskripsi: "Kajian akbar menyambut bulan suci Ramadhan bersama penceramah nasional."
  },
  {
    id: 2,
    nama_event: "Turnamen Futsal Dekan Cup",
    kategori: "Olahraga",
    tanggal: "2026-07-20",
    lokasi: "Lapangan Futsal UIR",
    penanggung_jawab: "Budi Santoso",
    kuota: 80,
    status: "Berlangsung",
    deskripsi: "Kompetisi futsal tahunan antar fakultas di lingkungan UIR."
  },
  {
    id: 3,
    nama_event: "Workshop Karya Tulis Ilmiah",
    kategori: "Workshop",
    tanggal: "2026-06-10",
    lokasi: "Ruang Seminar Fakultas Teknik",
    penanggung_jawab: "Dr. Sari Wulandari",
    kuota: 60,
    status: "Selesai",
    deskripsi: "Pelatihan penulisan karya tulis ilmiah untuk mahasiswa tingkat akhir."
  }
];
let nextId = 4;
let editingId = null;
let deletingId = null;

// ==========================================================
// ELEMEN DOM
// ==========================================================
const board = document.getElementById('board');
const emptyState = document.getElementById('emptyState');
const eventCount = document.getElementById('eventCount');
const searchInput = document.getElementById('searchInput');
const filterStatus = document.getElementById('filterStatus');

const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const eventForm = document.getElementById('eventForm');
const btnOpenAdd = document.getElementById('btnOpenAdd');
const btnCloseModal = document.getElementById('btnCloseModal');
const btnCancel = document.getElementById('btnCancel');

const deleteOverlay = document.getElementById('deleteOverlay');
const deleteMessage = document.getElementById('deleteMessage');
const btnConfirmDelete = document.getElementById('btnConfirmDelete');
const btnCancelDelete = document.getElementById('btnCancelDelete');

const toast = document.getElementById('toast');

const emptyTitle = emptyState.querySelector('h3');
const emptyText = emptyState.querySelector('p');

// ==========================================================
// UTIL
// ==========================================================
function formatTanggal(tgl){
  const d = new Date(tgl + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' });
}

const kategoriIcon = {
  'Seminar': '🎤',
  'Workshop': '🛠️',
  'Olahraga': '🏆',
  'Kompetisi': '🥇',
  'Keagamaan': '🕌',
  'Bakti Sosial': '🤝',
  'Lainnya': '✦'
};
function getKategoriIcon(kategori){
  return kategoriIcon[kategori] || '✦';
}

function statusClass(status){
  if (status === 'Akan Datang') return 'upcoming';
  if (status === 'Berlangsung') return 'ongoing';
  if (status === 'Selesai') return 'done';
  return 'cancelled';
}

let toastTimer = null;
function showToast(msg){
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

// ==========================================================
// READ — Render daftar event (dengan pencarian & filter)
// ==========================================================
function renderEvents(){
  const keyword = searchInput.value.trim().toLowerCase();
  const statusF = filterStatus.value;

  let filtered = events.filter(ev => {
    const matchKeyword = ev.nama_event.toLowerCase().includes(keyword);
    const matchStatus = statusF === '' || ev.status === statusF;
    return matchKeyword && matchStatus;
  });

  filtered = filtered.slice().sort((a,b) => new Date(a.tanggal) - new Date(b.tanggal));

  eventCount.textContent = `${events.length} event tercatat`;

  if (filtered.length === 0){
    board.innerHTML = '';
    emptyState.style.display = 'block';
    if (events.length === 0){
      emptyTitle.textContent = 'Belum ada event';
      emptyText.textContent = 'Tambahkan event kampus pertama kamu lewat tombol di atas.';
    } else {
      emptyTitle.textContent = 'Tidak ada event yang cocok';
      emptyText.textContent = 'Coba ubah kata kunci pencarian atau filter status.';
    }
    return;
  }

  emptyState.style.display = 'none';

  board.innerHTML = filtered.map(ev => `
    <div class="card">
      <span class="stamp ${statusClass(ev.status)}">${escapeHtml(ev.status)}</span>
      <div class="dome-icon" title="${escapeHtml(ev.kategori)}">${getKategoriIcon(ev.kategori)}</div>
      <div class="kategori">${escapeHtml(ev.kategori)}</div>
      <h3>${escapeHtml(ev.nama_event)}</h3>
      <div class="meta-line">📅 ${formatTanggal(ev.tanggal)}</div>
      <div class="meta-line">📍 ${escapeHtml(ev.lokasi)}</div>
      <div class="meta-line">👤 ${escapeHtml(ev.penanggung_jawab)}</div>
      <div class="meta-line">🎟️ Kuota: ${ev.kuota} peserta</div>
      <div class="card-actions">
        <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${ev.id}">Ubah</button>
        <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${ev.id}">Hapus</button>
      </div>
    </div>
  `).join('');
}

// Delegasi event klik untuk tombol Ubah / Hapus di setiap kartu
board.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = parseInt(btn.getAttribute('data-id'), 10);
  if (btn.getAttribute('data-action') === 'edit') openEditModal(id);
  if (btn.getAttribute('data-action') === 'delete') openDeleteModal(id);
});

// ==========================================================
// CREATE & UPDATE — Modal form
// ==========================================================
function openAddModal(){
  editingId = null;
  modalTitle.textContent = 'Tambah Event';
  eventForm.reset();
  document.getElementById('status').value = 'Akan Datang';
  modalOverlay.classList.add('open');
}

function openEditModal(id){
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  editingId = id;
  modalTitle.textContent = 'Ubah Event';

  document.getElementById('nama_event').value = ev.nama_event;
  document.getElementById('kategori').value = ev.kategori;
  document.getElementById('tanggal').value = ev.tanggal;
  document.getElementById('lokasi').value = ev.lokasi;
  document.getElementById('penanggung_jawab').value = ev.penanggung_jawab;
  document.getElementById('kuota').value = ev.kuota;
  document.getElementById('status').value = ev.status;
  document.getElementById('deskripsi').value = ev.deskripsi;

  modalOverlay.classList.add('open');
}

function closeModal(){
  modalOverlay.classList.remove('open');
  editingId = null;
  eventForm.reset();
}

eventForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const data = {
    nama_event: document.getElementById('nama_event').value.trim(),
    kategori: document.getElementById('kategori').value,
    tanggal: document.getElementById('tanggal').value,
    lokasi: document.getElementById('lokasi').value.trim(),
    penanggung_jawab: document.getElementById('penanggung_jawab').value.trim(),
    kuota: parseInt(document.getElementById('kuota').value, 10) || 0,
    status: document.getElementById('status').value,
    deskripsi: document.getElementById('deskripsi').value.trim()
  };

  if (editingId){
    // UPDATE
    const idx = events.findIndex(e => e.id === editingId);
    if (idx !== -1){
      events[idx] = { ...events[idx], ...data };
      showToast('Event berhasil diperbarui.');
    }
  } else {
    // CREATE
    events.push({ id: nextId++, ...data });
    showToast('Event baru berhasil ditambahkan.');
  }

  closeModal();
  renderEvents();
});

// ==========================================================
// DELETE — Modal konfirmasi
// ==========================================================
function openDeleteModal(id){
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  deletingId = id;
  deleteMessage.textContent = `Yakin ingin menghapus event "${ev.nama_event}"? Tindakan ini tidak dapat dibatalkan.`;
  deleteOverlay.classList.add('open');
}

function closeDeleteModal(){
  deleteOverlay.classList.remove('open');
  deletingId = null;
}

btnConfirmDelete.addEventListener('click', () => {
  if (deletingId){
    events = events.filter(e => e.id !== deletingId);
    showToast('Event berhasil dihapus.');
  }
  closeDeleteModal();
  renderEvents();
});

btnCancelDelete.addEventListener('click', closeDeleteModal);

// ==========================================================
// EVENT LISTENERS
// ==========================================================
btnOpenAdd.addEventListener('click', openAddModal);
btnCloseModal.addEventListener('click', closeModal);
btnCancel.addEventListener('click', closeModal);
searchInput.addEventListener('input', renderEvents);
filterStatus.addEventListener('change', renderEvents);

// Tutup modal jika klik di luar area modal
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
deleteOverlay.addEventListener('click', (e) => {
  if (e.target === deleteOverlay) closeDeleteModal();
});

// Tutup modal dengan tombol Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape'){
    closeModal();
    closeDeleteModal();
  }
});

// ==========================================================
// INISIALISASI
// ==========================================================
renderEvents();
