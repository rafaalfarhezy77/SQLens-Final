import Link from "next/link";
import { ArrowRight, BookOpen, Copy, Database, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireDosen } from "@/lib/auth/guards";
import { listMyClassrooms } from "@/lib/api/server/classrooms";
import {
  getStudentActivitiesForLecturer,
  getStudentProgressForLecturer,
} from "@/lib/api/server/lecturer";
import { listMaterialsForCurrentUser } from "@/lib/api/server/materials";
import { getSharedDatasets } from "@/lib/api/server/shared-datasets";

export default async function LecturerPage() {
  await requireDosen();

  const [classroomsRes, progressRes, activitiesRes, materialsRes, datasetsRes] =
    await Promise.allSettled([
      listMyClassrooms(),
      getStudentProgressForLecturer(),
      getStudentActivitiesForLecturer(),
      listMaterialsForCurrentUser(),
      getSharedDatasets(),
    ]);

  const hasError =
    classroomsRes.status === "rejected" ||
    progressRes.status === "rejected" ||
    activitiesRes.status === "rejected" ||
    materialsRes.status === "rejected" ||
    datasetsRes.status === "rejected";

  const classrooms =
    classroomsRes.status === "fulfilled" ? classroomsRes.value : [];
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
        title="Dashboard Dosen"
        badge="PORTAL DOSEN"
        description="Ringkasan agregat dari seluruh kelas yang Anda ampu, termasuk jumlah mahasiswa terdaftar, materi, dataset, dan aktivitas kueri."
        actions={
          <Button
            href="/dashboard/classrooms"
            icon={<ArrowRight size={15} />}
          >
            Kelola Kelas Saya
          </Button>
        }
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Kelas Aktif", classrooms.length],
          ["Mahasiswa", studentsCount],
          ["Aktivitas Query", activitiesCount],
          ["Materi", materialsCount],
          ["Dataset Kelas", datasetsCount],
        ].map(([label, value]) => (
          <Card key={String(label)} variant="white">
            <CardHeader>
              <CardTitle className="text-xs font-mono uppercase tracking-wider text-black/60">
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Classrooms Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2">
          <h2 className="text-lg font-black uppercase tracking-tight text-[#111111] flex items-center gap-2">
            <Users size={18} />
            <span>Kelas yang Anda Ampu</span>
          </h2>
          <Link
            href="/dashboard/classrooms"
            className="font-mono text-xs font-bold underline hover:text-black/70"
          >
            Lihat Semua Kelas →
          </Link>
        </div>

        {classrooms.length === 0 ? (
          <Card variant="white">
            <CardContent className="p-8 text-center space-y-4">
              <p className="font-black text-lg uppercase">
                Belum Ada Kelas yang Dibuat
              </p>
              <p className="text-sm text-black/70 max-w-md mx-auto">
                Buat kelas pertama Anda untuk mendapatkan kode kelas,
                mengunggah materi dan dataset khusus kelas, serta memantau
                progres mahasiswa.
              </p>
              <Button href="/dashboard/classrooms">Buat Kelas Pertama</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {classrooms.slice(0, 6).map((cls) => (
              <Link
                key={cls.id}
                href={`/dashboard/classrooms/${cls.id}`}
                className="block group"
              >
                <Card
                  variant="white"
                  interactive
                  className="h-full flex flex-col justify-between"
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {cls.courseCode ? (
                        <Badge variant="yellow">{cls.courseCode}</Badge>
                      ) : (
                        <Badge variant="outline">Kelas</Badge>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold bg-[#F7F7F2] border border-[#111111] px-2 py-0.5">
                        <Copy size={11} /> {cls.joinCode}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-black text-lg uppercase tracking-tight group-hover:underline">
                        {cls.name}
                      </h3>
                      {cls.description ? (
                        <p className="text-xs text-black/70 line-clamp-2 mt-1">
                          {cls.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="px-5 py-3 border-t-2 border-[#111111] bg-[#F7F7F2] flex items-center gap-4 text-[11px] font-mono font-bold text-black/80">
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} /> {cls.memberCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen size={12} /> {cls.materialCount}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Database size={12} /> {cls.datasetCount}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <Button href="/dashboard/classrooms">Kelola Kelas Saya</Button>
        <Button href="/dashboard/playground" variant="secondary">
          SQL Playground
        </Button>
      </div>
    </div>
  );
}
