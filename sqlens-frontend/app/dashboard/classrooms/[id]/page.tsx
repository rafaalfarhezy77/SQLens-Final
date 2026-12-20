import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClassroomWorkspace } from "@/components/classrooms/classroom-workspace";
import { requireSession } from "@/lib/auth/guards";
import { getClassroomDetail } from "@/lib/api/server/classrooms";
import { listMaterialsForCurrentUser } from "@/lib/api/server/materials";
import { getSharedDatasets } from "@/lib/api/server/shared-datasets";
import { getStudyCases } from "@/lib/api/server/study-cases";
import {
  getStudentActivitiesForLecturer,
  getStudentProgressForLecturer,
} from "@/lib/api/server/lecturer";

export const metadata: Metadata = {
  title: "Ruang Kelas",
  description:
    "Materi, dataset SQL kelas, daftar anggota, dan pemantauan progres mahasiswa.",
};

export default async function ClassroomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;

  const classroom = await getClassroomDetail(id);
  if (!classroom) {
    notFound();
  }

  const isOwner = session.role === "dosen" && classroom.teacherId === session.id;

  const [materialsRes, datasetsRes, studyCasesRes, activitiesRes, progressRes] =
    await Promise.allSettled([
      listMaterialsForCurrentUser(classroom.id),
      getSharedDatasets(classroom.id),
      getStudyCases(),
      isOwner
        ? getStudentActivitiesForLecturer(classroom.id)
        : Promise.resolve([]),
      isOwner
        ? getStudentProgressForLecturer(classroom.id)
        : Promise.resolve([]),
    ]);

  return (
    <ClassroomWorkspace
      initialClassroom={classroom}
      initialMaterials={
        materialsRes.status === "fulfilled" ? materialsRes.value : []
      }
      initialDatasets={
        datasetsRes.status === "fulfilled" ? datasetsRes.value : []
      }
      studyCases={
        studyCasesRes.status === "fulfilled" ? studyCasesRes.value : []
      }
      initialActivities={
        activitiesRes.status === "fulfilled" ? activitiesRes.value : []
      }
      initialProgress={
        progressRes.status === "fulfilled" ? progressRes.value : []
      }
      role={session.role}
      currentUserId={session.id}
    />
  );
}
