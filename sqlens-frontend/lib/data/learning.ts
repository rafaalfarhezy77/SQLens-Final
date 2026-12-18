import { unstable_cache } from "next/cache";

export interface LessonSection {
  heading: string;
  body: string;
  codeExample?: string;
}

export interface LessonPitfall {
  mistake: string;
  explanation: string;
  fix: string;
}

export interface LessonQuizQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonModule {
  id: string;
  slug: string;
  title: string;
  difficulty: "Dasar" | "Menengah" | "Lanjut";
  status: "Selesai" | "Sedang Berjalan" | "Belum Dimulai";
  progressPercent: number;
  description: string;
  overview: string;
  estimatedMinutes: number;
  executionOrderNote: string;
  detailedSections: LessonSection[];
  commonPitfalls: LessonPitfall[];
  keyConcepts: string[];
  sampleQuery: string;
  queryExplanation: string;
  quiz: LessonQuizQuestion[];
}

export const LEARNING_MODULES: LessonModule[] = [
  {
    id: "MOD-01",
    slug: "sql-fundamentals",
    title: "Fondasi Sintaksis & Proyeksi Kolom (SELECT)",
    difficulty: "Dasar",
    status: "Belum Dimulai",
    progressPercent: 0,
    estimatedMinutes: 8,
    description:
      "Mempelajari struktur deklaratif SQL, proyeksi kolom, penggunaan alias (AS), dan eliminasi duplikasi.",
    overview:
      "Perintah SELECT adalah blok bangunan paling mendasar dalam SQL. Berbeda dengan bahasa prosedural (seperti Python atau C), SQL bersifat deklaratif: kita menyatakan data apa yang ingin dilihat, lalu mesin database (DBMS) menentukan cara mengambil dan memproyeksikannya tanpa mengubah tabel fisik.",
    executionOrderNote:
      "Walaupun kita selalu menuliskan SELECT di baris paling atas, mesin database membaca sumber tabel dari klausa FROM terlebih dahulu, barulah memilih dan memberi alias kolom pada tahap SELECT.",
    detailedSections: [
      {
        heading: "1. Mengambil Semua Kolom vs Proyeksi Spesifik",
        body: "Gunakan tanda bintang (*) untuk melihat seluruh kolom saat eksplorasi awal. Namun, pada aplikasi nyata, biasakan menyebut nama kolom secara eksplisit agar hasil query lebih ringkas, aman dari perubahan struktur tabel, dan mudah dibaca.",
        codeExample: "SELECT id, name, major FROM students;",
      },
      {
        heading: "2. Memberi Nama Alias Kolom dengan AS & DISTINCT",
        body: "Kata kunci AS memberi nama sementara (alias) pada kolom hasil tanpa mengubah skema tabel asli. Sementara DISTINCT menghapus baris duplikat pada kolom hasil proyeksi.",
        codeExample:
          "SELECT DISTINCT major AS program_studi FROM students;",
      },
    ],
    commonPitfalls: [
      {
        mistake: "Mengira SELECT dieksekusi pertama oleh database",
        explanation:
          "Karena SELECT ditulis di awal query, pemula sering mengira kolom langsung dikenal sebelum FROM. Padahal DBMS membaca tabel FROM dulu baru menjalankan proyeksi SELECT.",
        fix: "Ingat urutan logis dasar: FROM (baca tabel) → SELECT (pilih & alias kolom).",
      },
      {
        mistake: "Salah eja nama kolom atau lupa tanda koma pemisah kolom",
        explanation:
          "Menulis SELECT id name FROM students tanpa koma membuat SQL menganggap 'name' sebagai alias dari kolom 'id', bukan kolom kedua.",
        fix: "Selalu pisahkan setiap daftar kolom di klausa SELECT dengan tanda koma (,).",
      },
    ],
    keyConcepts: [
      "Proyeksi kolom tertentu vs SELECT *",
      "Kolom Alias menggunakan klausa AS",
      "Kalkulasi aritmatika dalam ekspresi proyeksi",
      "Eliminasi duplikasi menggunakan SELECT DISTINCT",
    ],
    sampleQuery: "SELECT id, name AS nama_mahasiswa, major FROM students;",
    queryExplanation:
      "Query ini membaca seluruh baris tabel students (FROM), lalu memproyeksikan kolom id, name (dialias menjadi nama_mahasiswa), dan major (SELECT).",
    quiz: [
      {
        id: "mod01-q1",
        question:
          "Pada query `SELECT id, name AS nama_mhs FROM students;`, tahap mana yang sebenarnya diproses lebih dulu oleh mesin database?",
        options: [
          "SELECT untuk membuat alias nama_mhs",
          "FROM untuk membaca baris dari tabel students",
          "AS untuk mengganti nama kolom permanen di tabel",
          "Semuanya dieksekusi acak tanpa urutan",
        ],
        correctIndex: 1,
        explanation:
          "Mesin database selalu membaca sumber data pada klausa FROM terlebih dahulu sebelum memproyeksikan kolom pada klausa SELECT.",
      },
      {
        id: "mod01-q2",
        question:
          "Apa efek kata kunci AS pada query `SELECT name AS nama_mahasiswa FROM students;`?",
        options: [
          "Mengubah nama kolom name secara permanen di database",
          "Menghapus baris yang memiliki nama sama",
          "Memberi nama tampilan sementara pada hasil query saja",
          "Menyaring mahasiswa yang bernama nama_mahasiswa",
        ],
        correctIndex: 2,
        explanation:
          "Klausa AS hanya memberi label alias pada kolom di tabel hasil (result set) dan tidak mengubah skema tabel asli.",
      },
      {
        id: "mod01-q3",
        question:
          "Klausa apa yang digunakan jika kita ingin menampilkan daftar jurusan unik tanpa duplikasi dari tabel students?",
        codeSnippet: "SELECT ____ major FROM students;",
        options: ["UNIQUE", "DISTINCT", "FILTER", "ONLY"],
        correctIndex: 1,
        explanation:
          "SQL menggunakan `SELECT DISTINCT nama_kolom` untuk mengeliminasi baris yang nilainya duplikat.",
      },
    ],
  },
  {
    id: "MOD-02",
    slug: "filtering-where",
    title: "Filtering Baris & Predikat Logika (WHERE)",
    difficulty: "Dasar",
    status: "Belum Dimulai",
    progressPercent: 0,
    estimatedMinutes: 10,
    description:
      "Memahami evaluasi predikat kondisi boolean per baris: operator perbandingan, AND, OR, dan urutan eksekusi terhadap SELECT.",
    overview:
      "Klausa WHERE menyaring data baris demi baris sebelum proyeksi SELECT dilakukan. Setiap baris diuji terhadap ekspresi boolean: baris yang menghasilkan TRUE dipertahankan, sedangkan FALSE atau NULL disaring keluar.",
    executionOrderNote:
      "Urutan eksekusi logis: FROM → WHERE → SELECT. Karena WHERE berjalan SEBELUM SELECT, alias kolom yang dibuat di SELECT belum dikenal di dalam klausa WHERE!",
    detailedSections: [
      {
        heading: "1. Evaluasi Baris demi Baris & Operator Logika",
        body: "Gunakan operator perbandingan (=, !=, >, >=, <, <=) bersama AND, OR, dan NOT untuk menggabungkan kondisi. Untuk nilai teks (string), selalu bungkus dengan tanda kutip tunggal ('Basis Data').",
        codeExample:
          "SELECT * FROM scores WHERE score >= 80 AND course = 'Basis Data';",
      },
      {
        heading: "2. Mengapa Alias di SELECT Tidak Bisa Dipakai di WHERE?",
        body: "Ini adalah miskonsepsi nomor satu bagi mahasiswa baru. Database mengeksekusi WHERE terlebih dahulu pada kolom asli tabel sebelum SELECT berjalan untuk memberi alias.",
        codeExample:
          "-- BENAR: pakai nama kolom asli 'name' di WHERE\nSELECT id, name AS nama_mhs FROM students WHERE name = 'Andi Pratama';",
      },
    ],
    commonPitfalls: [
      {
        mistake: "Menggunakan alias kolom SELECT di dalam klausa WHERE",
        explanation:
          "Contoh: `SELECT name AS nama_mhs FROM students WHERE nama_mhs = 'Andi';`. Ini pasti error karena saat WHERE dievaluasi, tahap SELECT belum berjalan sehingga alias `nama_mhs` belum ada.",
        fix: "Selalu gunakan nama kolom asli tabel (misal `name`) di dalam klausa WHERE.",
      },
      {
        mistake: "Memakai tanda kutip ganda (\"\") untuk nilai teks di PostgreSQL",
        explanation:
          "Di PostgreSQL, kutip ganda dipakai untuk nama kolom/tabel, bukan nilai string. String harus memakai kutip tunggal ('Informatika').",
        fix: "Gunakan kutip tunggal untuk membandingkan teks: `WHERE major = 'Informatika'`.",
      },
    ],
    keyConcepts: [
      "Evaluasi predikat per baris (Row-by-Row evaluation)",
      "Operator logika: AND, OR, NOT",
      "Pencarian rentang nilai: BETWEEN ... AND ...",
      "Pencarian keanggotaan himpunan: IN (...)",
    ],
    sampleQuery:
      "SELECT * FROM scores WHERE score >= 80 AND course = 'Basis Data';",
    queryExplanation:
      "DBMS memindai tabel scores (FROM), menguji tiap baris dengan kondisi score >= 80 AND course = 'Basis Data' (WHERE), lalu menampilkan semua kolom baris yang lolos (SELECT).",
    quiz: [
      {
        id: "mod02-q1",
        question:
          "Mengapa query `SELECT name AS nama_mhs FROM students WHERE nama_mhs = 'Andi Pratama';` menghasilkan error?",
        options: [
          "Tanda sama dengan (=) tidak boleh untuk teks",
          "Klausa WHERE dieksekusi sebelum SELECT, sehingga alias nama_mhs belum dikenal",
          "Tabel students tidak mendukung alias AS",
          "Karena harus memakai HAVING bukan SELECT",
        ],
        correctIndex: 1,
        explanation:
          "Dalam urutan eksekusi SQL, FROM dan WHERE berjalan lebih awal daripada SELECT. Alias kolom dari SELECT baru dibuat setelah penyaringan WHERE selesai.",
      },
      {
        id: "mod02-q2",
        question:
          "Pada tahap WHERE, apa yang terjadi pada baris yang evaluasi kondisinya menghasilkan FALSE atau NULL?",
        options: [
          "Tetap ditampilkan dengan nilai kosong",
          "Dibuang (filtered out) dan tidak dikirim ke tahap SELECT",
          "Diubah nilainya menjadi 0",
          "Membuat seluruh query gagal dieksekusi",
        ],
        correctIndex: 1,
        explanation:
          "WHERE hanya mempertahankan baris yang ekspresi kondisinya bernilai TRUE.",
      },
      {
        id: "mod02-q3",
        question:
          "Manakah penulisan WHERE yang tepat untuk mencari nilai antara 70 sampai 90 inklusif?",
        options: [
          "WHERE score BETWEEN 70 AND 90",
          "WHERE score IN (70, 90)",
          "WHERE score = 70 OR 90",
          "WHERE score > 70 AND < 90",
        ],
        correctIndex: 0,
        explanation:
          "Operator `BETWEEN 70 AND 90` menyertakan batas bawah (70) dan batas atas (90) secara inklusif.",
      },
    ],
  },
  {
    id: "MOD-03",
    slug: "sql-joins",
    title: "Relasi Multi-Tabel & Operasi JOIN",
    difficulty: "Menengah",
    status: "Belum Dimulai",
    progressPercent: 0,
    estimatedMinutes: 12,
    description:
      "Menghubungkan data dari tabel terpisah melalui kecocokan Primary Key dan Foreign Key dengan INNER JOIN dan LEFT JOIN.",
    overview:
      "JOIN adalah inti dari basis data relasional. Modul ini membimbing kamu memahami bagaimana dua tabel digabungkan berdasarkan kesamaan kunci relasi pada kondisi ON sebelum disaring oleh WHERE.",
    executionOrderNote:
      "Urutan eksekusi logis: FROM (tabel utama) → JOIN ... ON (gabungkan tabel relasi) → WHERE (saring hasil gabungan) → SELECT (pilih kolom).",
    detailedSections: [
      {
        heading: "1. Menghubungkan Primary Key & Foreign Key",
        body: "Tabel `students` menyimpan data mahasiswa dengan kunci utama `id`, sedangkan `scores` menyimpan nilai dengan kunci tamu `student_id`. Klausa JOIN mencocokkan kedua kolom tersebut.",
        codeExample:
          "SELECT s.name, sc.course, sc.score\nFROM students s\nINNER JOIN scores sc ON s.id = sc.student_id;",
      },
      {
        heading: "2. INNER JOIN vs LEFT OUTER JOIN",
        body: "INNER JOIN hanya mengembalikan pasangan baris yang cocok di kedua tabel. Sebaliknya, LEFT JOIN tetap mempertahankan seluruh baris dari tabel kiri (students) meskipun belum memiliki pasangan di tabel kanan (nilai akan bernilai NULL).",
        codeExample:
          "SELECT s.name, sc.score\nFROM students s\nLEFT JOIN scores sc ON s.id = sc.student_id;",
      },
    ],
    commonPitfalls: [
      {
        mistake: "Lupa menulis kondisi ON saat melakukan JOIN",
        explanation:
          "Menggabungkan dua tabel tanpa syarat ON yang jelas bisa memicu hasil perkalian silang (Cartesian Product) yang jumlah barisnya membengkak dan tidak akurat.",
        fix: "Selalu tuliskan kondisi relasi pada klausa ON, misalnya `ON s.id = sc.student_id`.",
      },
      {
        mistake: "Nama kolom ambigu (misal sama-sama punya kolom `id`)",
        explanation:
          "Tabel `students` dan `scores` sama-sama memiliki kolom `id`. Jika menulis `SELECT id`, DBMS bingung kolom `id` tabel mana yang dimaksud.",
        fix: "Gunakan prefix nama atau alias tabel, seperti `s.id` dan `sc.id`.",
      },
    ],
    keyConcepts: [
      "Prinsip kecocokan Primary Key dan Foreign Key",
      "INNER JOIN: irisan data yang cocok di kedua tabel",
      "LEFT OUTER JOIN: seluruh baris tabel kiri dipertahankan",
      "Visualisasi evaluasi predikat ON vs WHERE",
    ],
    sampleQuery:
      "SELECT s.name, sc.score FROM students s JOIN scores sc ON s.id = sc.student_id WHERE sc.score >= 80;",
    queryExplanation:
      "Tabel students digabungkan dengan scores melalui s.id = sc.student_id (JOIN), lalu hasilnya disaring dengan sc.score >= 80 (WHERE) sebelum kolom name dan score diproyeksikan (SELECT).",
    quiz: [
      {
        id: "mod03-q1",
        question:
          "Jika tabel `students` punya 4 baris dan `scores` juga punya kolom `id`, bagaimana cara menghindari error kolom ambigu saat SELECT?",
        options: [
          "Menghapus kolom id di salah satu tabel",
          "Menggunakan prefix nama/alias tabel seperti s.id atau students.id",
          "Menggunakan SELECT * saja tanpa JOIN",
          "Memindahkan JOIN ke setelah SELECT",
        ],
        correctIndex: 1,
        explanation:
          "Menyertakan prefix tabel atau alias (contoh: `s.id`) memberi tahu mesin database secara persis kolom milik tabel mana yang dimaksud.",
      },
      {
        id: "mod03-q2",
        question:
          "Apa perbedaan utama LEFT JOIN dibanding INNER JOIN pada `students LEFT JOIN scores`?",
        options: [
          "LEFT JOIN hanya mengambil data dari tabel kanan (scores)",
          "LEFT JOIN tetap mempertahankan seluruh mahasiswa di tabel kiri walau belum punya nilai di scores",
          "LEFT JOIN mengurutkan hasil dari Z ke A",
          "Tidak ada perbedaan, keduanya identik",
        ],
        correctIndex: 1,
        explanation:
          "LEFT JOIN mempertahankan semua baris dari tabel kiri; jika tidak ada kecocokan di tabel kanan, kolom tabel kanan diisi NULL.",
      },
      {
        id: "mod03-q3",
        question:
          "Dalam urutan eksekusi query `SELECT s.name, sc.score FROM students s JOIN scores sc ON s.id = sc.student_id WHERE sc.score >= 80;`, mana yang dieksekusi tepat setelah FROM & JOIN?",
        options: [
          "SELECT s.name, sc.score",
          "WHERE sc.score >= 80",
          "ORDER BY",
          "LIMIT",
        ],
        correctIndex: 1,
        explanation:
          "Setelah relasi tabel terbentuk melalui FROM dan JOIN, kondisi WHERE menyaring baris gabungan sebelum proyeksi SELECT.",
      },
    ],
  },
  {
    id: "MOD-04",
    slug: "aggregations",
    title: "Agregasi Data & Pengelompokan (GROUP BY & HAVING)",
    difficulty: "Menengah",
    status: "Belum Dimulai",
    progressPercent: 0,
    estimatedMinutes: 12,
    description:
      "Menggunakan fungsi agregat (COUNT, AVG, SUM, MIN, MAX), pengelompokan GROUP BY, serta penyaringan grup dengan HAVING.",
    overview:
      "Klausa GROUP BY mengubah himpunan baris individual menjadi ringkasan per kelompok. Di sini kamu juga memahami mengapa filter baris (WHERE) dan filter grup agregat (HAVING) memiliki posisi eksekusi yang berbeda.",
    executionOrderNote:
      "Urutan eksekusi logis penuh: FROM → JOIN → WHERE (saring baris) → GROUP BY (bentuk kelompok) → HAVING (saring kelompok) → SELECT (hitung & tampilkan) → ORDER BY → LIMIT.",
    detailedSections: [
      {
        heading: "1. Mengelompokkan Baris dengan GROUP BY",
        body: "Saat memakai fungsi agregat (COUNT, AVG, SUM, MIN, MAX) bersama kolom biasa seperti `major`, setiap kolom non-agregat di SELECT wajib dicantumkan di GROUP BY.",
        codeExample:
          "SELECT major, COUNT(id) AS jumlah_mhs\nFROM students\nGROUP BY major;",
      },
      {
        heading: "2. Perbedaan Fundamental WHERE vs HAVING",
        body: "WHERE menyaring baris mentah SEBELUM dikelompokkan (tidak boleh berisi COUNT/AVG). HAVING menyaring kelompok SETELAH GROUP BY terbentuk (boleh berisi kondisi agregat seperti `HAVING COUNT(id) >= 2`).",
        codeExample:
          "SELECT students.major, AVG(scores.score) AS rata_rata\nFROM students\nJOIN scores ON students.id = scores.student_id\nWHERE scores.score >= 70\nGROUP BY students.major\nHAVING COUNT(scores.id) >= 1\nORDER BY rata_rata DESC;",
      },
    ],
    commonPitfalls: [
      {
        mistake: "Menulis fungsi agregat seperti `WHERE COUNT(id) > 1`",
        explanation:
          "WHERE dieksekusi sebelum GROUP BY sehingga hasil hitungan grup belum ada. SQL akan langsung menolak fungsi agregat di dalam WHERE.",
        fix: "Pindahkan kondisi yang melibatkan fungsi agregat ke klausa HAVING setelah GROUP BY.",
      },
      {
        mistake: "Memilih kolom di SELECT yang tidak ada di GROUP BY",
        explanation:
          "Jika mengelompokkan berdasarkan `major`, memilih kolom `name` tanpa fungsi agregat membuat database bingung nama mahasiswa mana yang harus mewakili satu jurusan.",
        fix: "Pastikan semua kolom non-agregat pada SELECT tercantum di dalam GROUP BY.",
      },
    ],
    keyConcepts: [
      "Fungsi agregat: COUNT, SUM, AVG, MIN, MAX",
      "Pengelompokan atribut dengan GROUP BY",
      "Penyaringan grup hasil agregasi dengan HAVING",
      "Perbedaan krusial WHERE vs HAVING",
    ],
    sampleQuery:
      "SELECT major, COUNT(id) AS jumlah_mhs FROM students GROUP BY major HAVING COUNT(id) >= 2;",
    queryExplanation:
      "Data students dikelompokkan berdasarkan jurusan (GROUP BY), disaring hanya jurusan yang beranggotakan minimal 2 mahasiswa (HAVING), lalu diproyeksikan kolomnya (SELECT).",
    quiz: [
      {
        id: "mod04-q1",
        question:
          "Dalam urutan eksekusi logis SQL, di manakah posisi klausa SELECT terhadap GROUP BY dan HAVING?",
        options: [
          "SELECT selalu dieksekusi paling pertama sebelum FROM",
          "SELECT dieksekusi di antara WHERE dan GROUP BY",
          "SELECT dieksekusi SETELAH GROUP BY dan HAVING selesai",
          "SELECT dieksekusi setelah LIMIT",
        ],
        correctIndex: 2,
        explanation:
          "Urutan eksekusi mesin database adalah FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.",
      },
      {
        id: "mod04-q2",
        question:
          "Klausa manakah yang benar untuk menyaring jurusan yang rata-rata nilainya di atas 80?",
        options: [
          "WHERE AVG(score) > 80",
          "HAVING AVG(score) > 80",
          "GROUP BY AVG(score) > 80",
          "ORDER BY AVG(score) > 80",
        ],
        correctIndex: 1,
        explanation:
          "Fungsi agregat seperti AVG(score) harus disaring menggunakan HAVING karena baru dihitung setelah pengelompokan GROUP BY.",
      },
      {
        id: "mod04-q3",
        question:
          "Berapa kali ORDER BY boleh menggunakan alias kolom yang dibuat di SELECT (misal `ORDER BY rata_rata DESC`)?",
        options: [
          "Tidak pernah boleh, sama seperti WHERE",
          "Boleh! Karena ORDER BY dieksekusi SETELAH SELECT",
          "Hanya boleh jika memakai LIMIT",
          "Hanya boleh pada tabel tunggal tanpa JOIN",
        ],
        correctIndex: 1,
        explanation:
          "Berbeda dengan WHERE, klausa ORDER BY dieksekusi sesudah SELECT sehingga alias kolom yang didefinisikan di SELECT sudah dikenali.",
      },
    ],
  },
  {
    id: "MOD-05",
    slug: "subqueries",
    title: "Subquery & Common Table Expressions (CTE)",
    difficulty: "Lanjut",
    status: "Belum Dimulai",
    progressPercent: 0,
    estimatedMinutes: 15,
    description:
      "Menulis query bersarang (subquery) dan memodularisasi query kompleks menggunakan Common Table Expression (WITH).",
    overview:
      "Sering kali kita butuh membandingkan data terhadap hasil perhitungan query lain—misalnya mencari mahasiswa dengan nilai di atas rata-rata kelas. Subquery dan CTE (WITH) memecah masalah bertingkat tersebut menjadi langkah yang bersih dan mudah dibaca.",
    executionOrderNote:
      "Query di dalam CTE (WITH) atau Subquery dievaluasi terlebih dahulu untuk menghasilkan tabel sementara (virtual table), lalu digunakan oleh query utama.",
    detailedSections: [
      {
        heading: "1. Subquery di Dalam Klausa WHERE",
        body: "Scalar subquery mengembalikan satu nilai tunggal (misal rata-rata seluruh nilai) yang kemudian dipakai sebagai pembanding di klausa WHERE query utama.",
        codeExample:
          "SELECT student_id, score\nFROM scores\nWHERE score > (SELECT AVG(score) FROM scores);",
      },
      {
        heading: "2. Common Table Expression (CTE) dengan WITH",
        body: "CTE mendefinisikan blok query sementara bernama di bagian atas menggunakan `WITH nama_cte AS (...)`. Hasilnya bisa di-JOIN atau di-SELECT layaknya tabel biasa pada query utama.",
        codeExample:
          "WITH HighScores AS (\n  SELECT * FROM scores WHERE score >= 85\n)\nSELECT s.name, hs.score\nFROM students s\nJOIN HighScores hs ON s.id = hs.student_id;",
      },
    ],
    commonPitfalls: [
      {
        mistake: "Scalar subquery dengan operator `=` mengembalikan lebih dari 1 baris",
        explanation:
          "Menulis `WHERE student_id = (SELECT id FROM students)` akan gagal jika subquery menghasilkan lebih dari satu baris.",
        fix: "Gunakan operator `IN (...)` jika subquery mengembalikan banyak baris, atau pastikan subquery menghasilkan tepat 1 nilai.",
      },
      {
        mistake: "Memakai titik koma (;) di dalam blok CTE WITH",
        explanation:
          "CTE dan query utama di bawahnya adalah satu statement SQL yang utuh. Menaruh titik koma di tengah akan memutus query.",
        fix: "Letakkan titik koma (;) hanya di akhir keseluruhan query setelah SELECT utama.",
      },
    ],
    keyConcepts: [
      "Scalar Subquery vs Table Subquery",
      "Subquery di klausa WHERE dan FROM",
      "Klausul WITH (Common Table Expressions)",
      "Optimasi dan pemahaman alur eksekusi subquery",
    ],
    sampleQuery:
      "WITH HighScores AS (SELECT * FROM scores WHERE score >= 85) SELECT s.name, hs.score FROM students s JOIN HighScores hs ON s.id = hs.student_id;",
    queryExplanation:
      "CTE HighScores membentuk dataset sementara berisi nilai >= 85 terlebih dahulu, kemudian digabungkan (JOIN) dengan tabel students pada query utama.",
    quiz: [
      {
        id: "mod05-q1",
        question:
          "Apa tujuan utama menggunakan CTE (`WITH nama_cte AS (...)`) dibanding menulis subquery bersarang yang panjang?",
        options: [
          "Menghapus data lama di tabel secara otomatis",
          "Memecah logika query kompleks menjadi blok bernama yang lebih rapi dan mudah dibaca",
          "Memaksa database melewati tahap WHERE",
          "Mengubah tabel sementara menjadi tabel permanen di disk",
        ],
        correctIndex: 1,
        explanation:
          "CTE berfungsi seperti variabel tabel sementara dalam satu query sehingga logika bertingkat lebih mudah dipahami dan dirawat.",
      },
      {
        id: "mod05-q2",
        question:
          "Operator manakah yang aman dipakai di WHERE jika subquery di dalamnya dapat mengembalikan lebih dari 1 baris?",
        codeSnippet:
          "SELECT name FROM students WHERE id ____ (SELECT student_id FROM scores WHERE score >= 80);",
        options: ["=", "IN", ">", "AS"],
        correctIndex: 1,
        explanation:
          "Operator `IN` memeriksa keanggotaan terhadap himpunan banyak baris hasil subquery, sedangkan `=` hanya menerima tepat satu nilai.",
      },
      {
        id: "mod05-q3",
        question:
          "Apakah tabel sementara yang dibuat lewat `WITH HighScores AS (...)` tersimpan permanen di database setelah query selesai?",
        options: [
          "Ya, tersimpan permanen seperti CREATE TABLE",
          "Tidak, CTE hanya hidup selama eksekusi satu statement query tersebut",
          "Tersimpan selama 24 jam di browser",
          "Hanya tersimpan jika memakai ORDER BY",
        ],
        correctIndex: 1,
        explanation:
          "CTE bersifat sementara (ephemeral) dan hanya berlaku di dalam satu eksekusi query tempat ia didefinisikan.",
      },
    ],
  },
];

const getCachedModules = unstable_cache(
  async (): Promise<LessonModule[]> => LEARNING_MODULES,
  ["sqlens-learning-modules-v2"],
  { revalidate: 3600 },
);

export async function getAllModules(): Promise<LessonModule[]> {
  return getCachedModules();
}

export async function getModuleBySlug(
  slug: string,
): Promise<LessonModule | null> {
  const modules = await getCachedModules();
  const found = modules.find((m) => m.slug === slug);
  return found || null;
}
