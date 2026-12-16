import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requireDosen } from "@/lib/auth/guards";
import {
  getStudentActivitiesForLecturer,
  getStudentProgressForLecturer,
} from "@/lib/api/server/lecturer";
import { listMaterialsForCurrentUser } from "@/lib/api/server/materials";
import { getSharedDatasets } from "@/lib/api/server/shared-datasets";

export default async function LecturerPage() {
  await requireDosen();

  const [progressRes, activitiesRes, materialsRes, datasetsRes] =
    await Promise.allSettled([
      getStudentProgressForLecturer(),
      getStudentActivitiesForLecturer(),
      listMaterialsForCurrentUser(),
      getSharedDatasets(),
    ]);

  const hasError =
    progressRes.status === "rejected" ||
    activitiesRes.status === "rejected" ||
    materialsRes.status === "rejected" ||
    datasetsRes.status === "rejected";

  const studentsCount =
    progressRes.status === "fulfilled" ? progressRes.value.length : 0;
  const activitiesCount =
    activitiesRes.status === "fulfilled" ? activitiesRes.value.length : 0;
  const materialsCount =
    materialsRes.status === "fulfilled" ? materialsRes.value.length : 0;
  const datasetsCount =
    datasetsRes.status === "fulfilled" ? datasetsRes.value.length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Dosen/Asisten"
        badge="PORTAL DOSEN"
        description="Ringkasan data kelas, materi, dataset bersama, dan aktivitas mahasiswa dari database SQLens."
      />
      {hasError ? (
        <div
          role="alert"
          className="border-2 border-[#FF5A5F] bg-red-50 p-4 font-mono text-xs font-bold text-[#FF5A5F] shadow-[3px_3px_0_#FF5A5F]"
        >
          Sebagian data kelas belum dapat dimuat dari backend SQLens. Pastikan
          layanan FastAPI dan PostgreSQL aktif.
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Mahasiswa", studentsCount],
          ["Aktivitas Query", activitiesCount],
          ["Materi", materialsCount],
          ["Dataset Kelas", datasetsCount],
        ].map(([label, value]) => (
          <Card key={String(label)} variant="white">
            <CardHeader>
              <CardTitle>{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button href="/dashboard/lecturer/materials">
          Kelola Materi &amp; Dataset
        </Button>
        <Button href="/dashboard/lecturer/students" variant="secondary">
          Aktivitas Mahasiswa
        </Button>
        <Button href="/dashboard/lecturer/progress" variant="secondary">
          Progress Mahasiswa
        </Button>
        <Button href="/dashboard/playground" variant="secondary">
          SQL Playground
        </Button>
      </div>
    </div>
  );
}
