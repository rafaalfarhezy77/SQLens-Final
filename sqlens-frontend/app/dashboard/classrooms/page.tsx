import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ClassroomListClient } from "@/components/classrooms/classroom-list-client";
import { requireSession } from "@/lib/auth/guards";
import { listMyClassrooms } from "@/lib/api/server/classrooms";

export const metadata: Metadata = {
  title: "Kelas Saya",
  description:
    "Kelola kelas pengajaran atau bergabung ke kelas SQL menggunakan kode kelas dari dosen.",
};

export default async function ClassroomsPage() {
  const session = await requireSession();
  let classrooms: Awaited<ReturnType<typeof listMyClassrooms>> = [];
  let loadError = false;

  try {
    classrooms = await listMyClassrooms();
  } catch {
    loadError = true;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelas Saya"
        badge={session.role === "dosen" ? "PORTAL DOSEN" : "RUANG BELAJAR"}
        description={
          session.role === "dosen"
            ? "Buat dan kelola kelas Anda. Setiap kelas memiliki kode akses, materi, dataset SQL, dan pemantauan progres mahasiswa tersendiri."
            : "Gabung ke kelas dosen menggunakan kode kelas untuk mengakses materi, lampiran, dan dataset praktikum SQL khusus kelas."
        }
      />

      {loadError && (
        <div
          role="alert"
          className="border-2 border-[#FF5A5F] bg-red-50 p-4 font-mono text-xs font-bold text-[#FF5A5F] shadow-[3px_3px_0_#FF5A5F]"
        >
          Gagal memuat daftar kelas dari server SQLens. Pastikan layanan backend
          dan database aktif.
        </div>
      )}

      <ClassroomListClient
        initialClassrooms={classrooms}
        role={session.role}
      />
    </div>
  );
}
