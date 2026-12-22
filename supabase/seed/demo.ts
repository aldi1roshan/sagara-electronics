/** Fictional demonstration records. All addresses use the reserved `.example` domain. */
export const categories = [
  { slug: "laptops-computers", image: "LEN-E14G6-U5", id: ["Laptop & Komputer", "Laptop bisnis dan PC desktop untuk kantor, lapangan, dan ruang kelas."], en: ["Laptops & Computers", "Business laptops and desktop PCs for offices, field work and classrooms."] },
  { slug: "networking", image: "TPL-SG2428P", id: ["Perangkat Jaringan", "Router, switch, dan access point untuk koneksi kantor yang stabil."], en: ["Networking Equipment", "Routers, switches and access points for steady office connectivity."] },
  { slug: "printers-scanners", image: "EPS-L3250", id: ["Printer & Scanner", "Perangkat cetak dan pindai untuk dokumen harian hingga volume tinggi."], en: ["Printers & Scanners", "Printing and scanning for everyday documents through to high volume."] },
  { slug: "storage", image: "DEL-ME5012", id: ["Perangkat Penyimpanan", "SSD, drive portabel, dan storage array untuk data yang terus bertambah."], en: ["Storage Devices", "SSDs, portable drives and storage arrays for growing data."] },
  { slug: "cctv-security", image: "TPL-VC340", id: ["CCTV & Keamanan", "Kamera dan perekam untuk memantau toko, gudang, dan kantor."], en: ["CCTV & Security", "Cameras and recorders for watching over shops, warehouses and offices."] },
  { slug: "computer-accessories", image: "LOG-H390", id: ["Aksesori Komputer", "Keyboard, mouse, webcam, dan headset untuk meja kerja lengkap."], en: ["Computer Accessories", "Keyboards, mice, webcams and headsets for a complete desk."] },
  { slug: "servers-data-center", image: "DEL-R760XS", id: ["Server & Data Center", "Server menara dan rak untuk aplikasi, virtualisasi, dan berbagi berkas."], en: ["Servers & Data Center", "Tower and rack servers for applications, virtualization and file sharing."] },
  { slug: "consumer-electronics", image: "ASU-PA278CV", id: ["Monitor & Elektronik", "Monitor, tablet, dan proyektor untuk bekerja dan presentasi."], en: ["Displays & Electronics", "Monitors, tablets and projectors for work and presentations."] },
] as const;

export const brands = [
  ["Lenovo", "lenovo", "Laptop ThinkPad dan server ThinkSystem.", "ThinkPad laptops and ThinkSystem servers."],
  ["ASUS", "asus", "Laptop bisnis ExpertBook dan monitor ProArt.", "ExpertBook business laptops and ProArt monitors."],
  ["Dell", "dell", "Laptop, monitor, server PowerEdge, dan penyimpanan.", "Laptops, monitors, PowerEdge servers and storage."],
  ["HP", "hp", "PC desktop dan printer LaserJet untuk kantor.", "Desktop PCs and LaserJet printers for the office."],
  ["Acer", "acer", "Laptop TravelMate dan monitor hemat biaya.", "TravelMate laptops and cost-efficient monitors."],
  ["TP-Link", "tp-link", "Jaringan Omada dan kamera keamanan VIGI.", "Omada networking and VIGI security cameras."],
  ["Logitech", "logitech", "Keyboard, mouse, webcam, dan headset.", "Keyboards, mice, webcams and headsets."],
  ["Samsung", "samsung", "SSD dan tablet untuk kebutuhan profesional.", "SSDs and tablets for professional use."],
  ["Canon", "canon", "Printer laser multifungsi dan scanner dokumen.", "Multifunction laser printers and document scanners."],
  ["Epson", "epson", "Printer tangki tinta, scanner, dan proyektor.", "Ink tank printers, scanners and projectors."],
] as const;

export const users = [
  { key: "admin", email: "admin@sagara-electronics.example", name: "Dewi Anggraini", role: "ADMIN", phone: "+62 21 5550 0101" },
  { key: "sales1", email: "raka@sagara-electronics.example", name: "Raka Pratama", role: "SALES", phone: "+62 21 5550 0111" },
  { key: "sales2", email: "maya@sagara-electronics.example", name: "Maya Lestari", role: "SALES", phone: "+62 21 5550 0112" },
  { key: "sales3", email: "bagas@sagara-electronics.example", name: "Bagas Wicaksono", role: "SALES", phone: "+62 21 5550 0113" },
] as const;

// name, company, email, phone, country
export const customers = [
  ["Andi Saputra", "PT Nusa Logistik Prima", "andi@nusalogistik.example", "+62 21 5550 1201", "ID"],
  ["Siti Rahmawati", "Klinik Sehat Bersama", "siti@kliniksehat.example", "+62 22 5550 1202", "ID"],
  ["Budi Hartono", "CV Karya Mandiri Teknik", "budi@karyamandiri.example", "+62 31 5550 1203", "ID"],
  ["Rina Kusuma", "Yayasan Pendidikan Cendekia", "rina@cendekia.example", "+62 274 555 1204", "ID"],
  ["Hendra Gunawan", "PT Samudra Retailindo", "hendra@samudraretail.example", "+62 21 5550 1205", "ID"],
  ["Ayu Permata", "Hotel Puri Melati", "ayu@purimelati.example", "+62 361 555 1206", "ID"],
  ["Fajar Nugroho", "PT Arta Finansia Digital", "fajar@artafinansia.example", "+62 21 5550 1207", "ID"],
  ["Lim Wei Jie", "Straits Office Solutions Pte Ltd", "weijie@straitsoffice.example", "+65 5550 1208", "SG"],
  ["Nur Aisyah", "Borneo Agro Sdn Bhd", "aisyah@borneoagro.example", "+60 3 5550 1209", "MY"],
  ["Dimas Ardiansyah", "Studio Ruang Kreasi", "dimas@ruangkreasi.example", "+62 22 5550 1210", "ID"],
  ["Grace Tanoto", "PT Cahaya Farma Medika", "grace@cahayafarma.example", "+62 24 555 1211", "ID"],
  ["Yoga Setiawan", "Koperasi Tani Makmur", "yoga@tanimakmur.example", "+62 341 555 1212", "ID"],
  ["Maria da Costa", "Dili Trading Unipessoal", "maria@dilitrading.example", "+670 555 1213", "TL"],
  ["Rizky Maulana", "PT Baja Konstruksi Abadi", "rizky@bajakonstruksi.example", "+62 254 555 1214", "ID"],
  ["Putri Wulandari", "Bimbel Bintang Pelajar", "putri@bintangpelajar.example", "+62 21 5550 1215", "ID"],
] as const;

type Status = "NEW" | "ASSIGNED" | "CONTACTED" | "QUOTED" | "WON" | "LOST" | "CLOSED";
export type SeedInquiry = {
  c: number; days: number; sales?: 1 | 2 | 3; path: Status[]; items: [sku: string, qty: number][]; message: string; locale?: "en";
  note?: string; followUp?: ["CALL" | "EMAIL" | "WHATSAPP" | "MEETING", string, done: boolean];
};
// c = customer index, days = days before the seed runs, path = statuses after NEW
export const inquiries: SeedInquiry[] = [
  { c: 0, days: 0.1, path: [], items: [["LEN-E14G6-U5", 12], ["DEL-P2425H", 12]], message: "Mohon penawaran untuk pembaruan perangkat kantor pusat. Pengiriman ke Jakarta Utara." },
  { c: 5, days: 0.4, path: [], items: [["TPL-EAP650", 18], ["TPL-SG2428P", 2]], message: "Kami ingin memperbarui Wi-Fi di tiga lantai hotel. Apakah bisa survei lokasi?" },
  { c: 7, days: 1.2, path: [], items: [["LOG-MXM3S", 25], ["LOG-MXKEYS-S", 25]], message: "Please quote with delivery to Singapore and indicate lead time.", locale: "en" },
  { c: 9, days: 2.1, path: [], items: [["ASU-PA278CV", 4]], message: "Untuk studio desain, apakah ada unit demo?" },
  { c: 14, days: 2.8, sales: 1, path: ["ASSIGNED"], items: [["ACR-TMP214-I5", 20], ["EPS-EBE01", 3]], message: "Untuk ruang kelas baru, dibutuhkan sebelum awal semester." },
  { c: 2, days: 4.3, sales: 2, path: ["ASSIGNED"], items: [["HP-PT290G9-I5", 8], ["ACR-KA242Y", 8], ["LOG-MK270", 8]], message: "Paket PC lengkap untuk ruang administrasi." },
  { c: 4, days: 5.6, sales: 3, path: ["ASSIGNED", "CONTACTED"], items: [["TPL-VC340", 24], ["TPL-NVR1016H", 2]], message: "CCTV untuk dua gudang. Mohon rekomendasi hard disk untuk rekaman 30 hari.", note: "Rekaman 30 hari untuk 24 kamera membutuhkan perhitungan kapasitas. Perlu denah gudang.", followUp: ["CALL", "Membahas denah gudang dan posisi kamera.", true] },
  { c: 10, days: 8.2, sales: 1, path: ["ASSIGNED", "CONTACTED"], items: [["DEL-T150", 1], ["SAM-PM893-960", 2]], message: "Server untuk sistem apotek, berjalan 24 jam.", followUp: ["MEETING", "Pertemuan daring dengan vendor aplikasi apotek.", false] },
  { c: 6, days: 10.5, sales: 2, path: ["ASSIGNED", "CONTACTED", "QUOTED"], items: [["DEL-R760XS", 2], ["DEL-ME5012", 1]], message: "Klaster virtualisasi baru. Mohon sertakan opsi garansi.", note: "Calon pelanggan membandingkan dua konfigurasi memori: 64 GB dan 128 GB per server.", followUp: ["EMAIL", "Mengirim penawaran dua opsi konfigurasi.", true] },
  { c: 8, days: 13.9, sales: 3, path: ["ASSIGNED", "CONTACTED", "QUOTED"], items: [["SAM-TABS9FE", 15]], message: "Tablets for plantation field surveys. We need rugged cases as well if possible.", locale: "en", followUp: ["WHATSAPP", "Menanyakan keputusan atas penawaran tablet.", false] },
  { c: 3, days: 17.3, sales: 1, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON"], items: [["ASU-B1402-I5", 30], ["TPL-EAP650", 6]], message: "Laboratorium komputer untuk 30 siswa.", note: "Pengiriman dibagi dua tahap sesuai kesiapan ruangan.", followUp: ["CALL", "Konfirmasi jadwal pengiriman tahap pertama.", true] },
  { c: 1, days: 20.7, sales: 2, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON"], items: [["CAN-DRC225II", 2], ["HP-LJ4003DN", 1]], message: "Digitalisasi rekam medis." },
  { c: 11, days: 24.4, sales: 3, path: ["ASSIGNED", "CONTACTED", "LOST"], items: [["EPS-L3250", 5]], message: "Printer untuk lima kantor cabang koperasi.", note: "Memilih pemasok setempat karena waktu kirim lebih singkat." },
  { c: 12, days: 27.0, sales: 1, path: ["ASSIGNED", "CONTACTED"], items: [["TPL-ER605", 3], ["TPL-SG1024DE", 3]], message: "Branch office networking. Can you ship to Dili?", locale: "en" },
  { c: 13, days: 31.6, sales: 2, path: ["ASSIGNED", "CONTACTED", "QUOTED", "LOST"], items: [["DEL-LAT3450-I5", 10]], message: "Laptop untuk pengawas proyek." },
  { c: 0, days: 35.2, sales: 1, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["SAM-T7S-2TB", 10], ["LOG-H390", 20]], message: "Kebutuhan tim lapangan dan layanan pelanggan." },
  { c: 9, days: 39.8, sales: 3, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["SAM-990PRO-1TB", 6]], message: "Peningkatan workstation penyuntingan video." },
  { c: 4, days: 43.1, sales: 3, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON"], items: [["TPL-SG2428P", 3], ["TPL-EAP650", 10]], message: "Jaringan untuk toko baru di Bekasi." },
  { c: 6, days: 48.5, sales: 2, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["LEN-E14G6-U5", 15], ["LOG-MXM3S", 15]], message: "Perangkat karyawan baru." },
  { c: 5, days: 54.2, sales: 1, path: ["ASSIGNED", "CONTACTED", "LOST", "CLOSED"], items: [["TPL-VC540", 6], ["TPL-NVR1008H", 1]], message: "Kamera untuk area kolam dan parkir.", note: "Proyek ditunda sampai tahun anggaran berikutnya." },
  { c: 14, days: 59.7, sales: 2, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["EPS-EBE01", 4]], message: "Proyektor untuk cabang Depok." },
  { c: 2, days: 66.3, sales: 3, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["LEN-ST50V2", 1], ["SAM-870EVO-1TB", 4]], message: "Server berkas untuk gambar teknik." },
  { c: 7, days: 72.0, sales: 1, path: ["ASSIGNED", "CONTACTED", "QUOTED", "LOST", "CLOSED"], items: [["LEN-SR630V2", 2]], message: "Rack servers for a client refresh. Budgetary quote only.", locale: "en" },
  { c: 10, days: 78.4, sales: 2, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["EPS-DS530II", 2], ["EPS-L3250", 3]], message: "Pemindaian resep dan faktur." },
  { c: 3, days: 85.5, sales: 3, path: ["ASSIGNED", "CONTACTED", "QUOTED", "WON", "CLOSED"], items: [["HP-PT290G9-I5", 12], ["ACR-KA242Y", 12]], message: "PC untuk ruang guru dan perpustakaan." },
];
