import { PageHeader } from "@/components/layout/page-header";
import { requireDosen } from "@/lib/auth/guards";
import { getStudentProgressForLecturer } from "@/lib/api/server/lecturer";
import type { StudentProgress } from "@/lib/api/contracts/lecturer";

export default async function ProgressPage() {
  await requireDosen();
  let progress: StudentProgress[] = [];
  let loadError = false;
  try {
    progress = await getStudentProgressForLecturer();
  } catch {
    loadError = true;
    progress = [];
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress & Hasil Mahasiswa"
        badge="PORTAL DOSEN"
        description="Ringkasan capaian dan keberhasilan query mahasiswa berdasarkan data pembelajaran terkini."
      />
      {loadError ? (
        <div
          role="alert"
          className="border-2 border-[#111111] bg-[#FFE6E6] p-4 font-mono text-xs font-bold text-[#991B1B]"
        >
          Gagal memuat data progres mahasiswa dari server backend. Pastikan layanan FastAPI dan PostgreSQL aktif.
        </div>
      ) : null}
      {progress.length === 0 ? (
        <section className="border-2 border-[#111111] bg-white p-6 text-center font-mono text-xs text-[#666666]">
          Belum ada data progres mahasiswa yang tercatat.
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {progress.map((item) => (
            <article
              key={item.id}
              className="border-2 border-[#111111] bg-white p-4 shadow-[3px_3px_0_#111111]"
            >
              <h2 className="font-black">{item.studentName}</h2>
              <p className="text-xs">
                Progres Kurikulum: {item.progressPercent}% · Query berhasil:{" "}
                {item.successfulQueries}
              </p>
              <div className="mt-3 h-4 border-2 border-[#111111]">
                <div
                  className="h-full bg-[#FFD600]"
                  style={{ width: `${item.progressPercent}%` }}
                />
              </div>
              <p className="mt-1 text-xs font-mono">
                {item.progressPercent}% · aktivitas terakhir{" "}
                {item.latestActivity ?? "belum ada"}
              </p>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
