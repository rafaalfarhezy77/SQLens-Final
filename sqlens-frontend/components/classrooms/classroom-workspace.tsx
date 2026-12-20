"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Edit3,
  Loader2,
  LogOut,
  Paperclip,
  RefreshCw,
  Table,
  Trash2,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { stripMarkdownPreview } from "@/components/learning/markdown-content";
import { MaterialManager } from "@/components/lecturer/material-manager";
import { SharedDatasetManager } from "@/components/lecturer/shared-dataset-manager";
import type { ClassroomDetail } from "@/lib/api/contracts/classrooms";
import type {
  Material,
  StudentActivity,
  StudentProgress,
} from "@/lib/api/contracts/lecturer";
import type { SharedDataset } from "@/lib/api/contracts/shared-datasets";
import type { StudyCaseSummary } from "@/lib/api/contracts/study-cases";
import { buildMaterialPlaygroundUrl } from "@/lib/learning/material-links";

type TabKey = "materials" | "datasets" | "members" | "monitoring";

interface ClassroomWorkspaceProps {
  initialClassroom: ClassroomDetail;
  initialMaterials: Material[];
  initialDatasets: SharedDataset[];
  studyCases: StudyCaseSummary[];
  initialActivities: StudentActivity[];
  initialProgress: StudentProgress[];
  role: "mahasiswa" | "dosen";
  currentUserId: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "Belum ada aktivitas";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ClassroomWorkspace({
  initialClassroom,
  initialMaterials,
  initialDatasets,
  studyCases,
  initialActivities,
  initialProgress,
  role,
  currentUserId,
}: ClassroomWorkspaceProps) {
  const router = useRouter();
  const [classroom, setClassroom] = useState<ClassroomDetail>(initialClassroom);
  const [activeTab, setActiveTab] = useState<TabKey>("materials");
  const [copiedCode, setCopiedCode] = useState(false);
  const [isResettingCode, setIsResettingCode] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(initialClassroom.name);
  const [editCourseCode, setEditCourseCode] = useState(
    initialClassroom.courseCode,
  );
  const [editDescription, setEditDescription] = useState(
    initialClassroom.description,
  );
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const isOwner = role === "dosen" && classroom.teacherId === currentUserId;

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(classroom.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleResetCode() {
    if (
      !window.confirm(
        "Reset kode kelas? Kode lama tidak akan bisa dipakai lagi oleh mahasiswa baru.",
      )
    ) {
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    setIsResettingCode(true);
    try {
      const res = await fetch(
        `/api/classrooms/${encodeURIComponent(classroom.id)}/reset-code`,
        { method: "POST" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.message || "Gagal mereset kode kelas.");
        return;
      }
      setClassroom(data);
      setNoticeMsg(`Kode kelas diperbarui menjadi ${data.joinCode}.`);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mereset kode kelas.");
    } finally {
      setIsResettingCode(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setNoticeMsg(null);
    if (editName.trim().length < 3) {
      setErrorMsg("Nama kelas minimal 3 karakter.");
      return;
    }
    setIsSavingEdit(true);
    try {
      const res = await fetch(
        `/api/classrooms/${encodeURIComponent(classroom.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editName.trim(),
            courseCode: editCourseCode.trim(),
            description: editDescription.trim(),
          }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.message || "Gagal memperbarui informasi kelas.");
        return;
      }
      setClassroom(data);
      setIsEditOpen(false);
      setNoticeMsg("Informasi kelas berhasil diperbarui.");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleDeleteClassroom() {
    if (
      !window.confirm(
        `Hapus kelas "${classroom.name}"? Semua materi, lampiran, dan dataset khusus di kelas ini juga akan ikut dihapus permanen.`,
      )
    ) {
      return;
    }
    setErrorMsg(null);
    setIsDeleting(true);
    try {
      const res = await fetch(
        `/api/classrooms/${encodeURIComponent(classroom.id)}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => null);
        setErrorMsg(data?.message || "Gagal menghapus kelas.");
        return;
      }
      router.push("/dashboard/classrooms");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menghapus kelas.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleLeaveClassroom() {
    if (
      !window.confirm(
        `Keluar dari kelas "${classroom.name}"? Anda dapat bergabung kembali menggunakan kode kelas.`,
      )
    ) {
      return;
    }
    setErrorMsg(null);
    setIsLeaving(true);
    try {
      const res = await fetch(
        `/api/classrooms/${encodeURIComponent(classroom.id)}/leave`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => null);
        setErrorMsg(data?.message || "Gagal keluar dari kelas.");
        return;
      }
      router.push("/dashboard/classrooms");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat keluar dari kelas.");
    } finally {
      setIsLeaving(false);
    }
  }

  async function handleRemoveMember(memberUserId: string, memberName: string) {
    if (!window.confirm(`Keluarkan ${memberName} dari kelas ini?`)) {
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    setRemovingUserId(memberUserId);
    try {
      const res = await fetch(
        `/api/classrooms/${encodeURIComponent(classroom.id)}/members/${encodeURIComponent(memberUserId)}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => null);
        setErrorMsg(data?.message || "Gagal mengeluarkan anggota.");
        return;
      }
      setClassroom((prev) => ({
        ...prev,
        memberCount: Math.max(0, prev.memberCount - 1),
        members: prev.members.filter((m) => m.userId !== memberUserId),
      }));
      setNoticeMsg(`${memberName} telah dikeluarkan dari kelas.`);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan.");
    } finally {
      setRemovingUserId(null);
    }
  }

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      key: "materials",
      label: "Materi",
      icon: <BookOpen size={15} />,
      count: initialMaterials.length,
    },
    {
      key: "datasets",
      label: "Dataset Kelas",
      icon: <Database size={15} />,
      count: initialDatasets.length,
    },
    {
      key: "members",
      label: "Anggota",
      icon: <Users size={15} />,
      count: classroom.members.length + 1,
    },
  ];
  if (isOwner) {
    tabs.push({
      key: "monitoring",
      label: "Aktivitas & Progres",
      icon: <Activity size={15} />,
    });
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/classrooms"
        className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-black/70 hover:text-black hover:underline"
      >
        <ArrowLeft size={14} /> Kembali ke Kelas Saya
      </Link>

      {/* Classroom Header Banner */}
      <div className="border-4 border-[#111111] bg-white shadow-[6px_6px_0_#111111] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {classroom.courseCode ? (
                <Badge variant="yellow">{classroom.courseCode}</Badge>
              ) : (
                <Badge variant="outline">Kelas SQL</Badge>
              )}
              <span className="font-mono text-xs font-bold text-black/60">
                Pengajar: {classroom.teacherName}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#111111]">
              {classroom.name}
            </h1>
            {classroom.description ? (
              <p className="text-sm font-medium text-black/75 max-w-3xl">
                {classroom.description}
              </p>
            ) : null}
          </div>

          {/* Role Actions & Join Code */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            {isOwner ? (
              <>
                <div className="flex items-center gap-2 bg-[#FFF8CC] border-2 border-[#111111] px-3 py-2 shadow-[3px_3px_0_#111111]">
                  <div>
                    <span className="block font-mono text-[10px] font-bold uppercase text-black/60">
                      Kode Kelas
                    </span>
                    <span className="font-mono text-lg font-black tracking-widest text-[#111111]">
                      {classroom.joinCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 pl-2 border-l-2 border-[#111111]">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      title="Salin kode kelas"
                      className="p-1.5 border-2 border-[#111111] bg-white hover:bg-[#FFD600] cursor-pointer"
                    >
                      {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCode}
                      disabled={isResettingCode}
                      title="Reset kode kelas"
                      className="p-1.5 border-2 border-[#111111] bg-white hover:bg-[#FFD600] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        size={14}
                        className={isResettingCode ? "animate-spin" : ""}
                      />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditName(classroom.name);
                      setEditCourseCode(classroom.courseCode);
                      setEditDescription(classroom.description);
                      setIsEditOpen(true);
                    }}
                    icon={<Edit3 size={13} />}
                  >
                    Edit Kelas
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleDeleteClassroom}
                    disabled={isDeleting}
                    className="hover:bg-[#FF5A5F] hover:text-white"
                    icon={<Trash2 size={13} />}
                  >
                    {isDeleting ? "Menghapus..." : "Hapus"}
                  </Button>
                </div>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleLeaveClassroom}
                disabled={isLeaving}
                className="hover:bg-[#FF5A5F] hover:text-white"
                icon={<LogOut size={14} />}
              >
                {isLeaving ? "Keluar..." : "Keluar Kelas"}
              </Button>
            )}
          </div>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div
            role="alert"
            className="p-3 bg-red-50 border-2 border-[#FF5A5F] text-xs font-mono font-bold text-[#FF5A5F] flex items-center gap-2"
          >
            <AlertCircle size={15} />
            <span>{errorMsg}</span>
          </div>
        )}
        {noticeMsg && (
          <div className="p-3 bg-[#E6FBF2] border-2 border-[#111111] text-xs font-mono font-bold text-[#111111] flex items-center gap-2">
            <CheckCircle2 size={15} className="text-[#00A86B]" />
            <span>{noticeMsg}</span>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div
        role="tablist"
        aria-label="Navigasi Ruang Kelas"
        className="flex flex-wrap gap-2 border-b-4 border-[#111111] pb-3"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-xs font-black uppercase border-2 border-[#111111] cursor-pointer transition-all ${
                isActive
                  ? "bg-[#FFD600] text-[#111111] shadow-[3px_3px_0_#111111] -translate-y-0.5"
                  : "bg-white text-[#111111] hover:bg-[#F7F7F2]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span className="px-1.5 py-0.5 bg-[#111111] text-white text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MATERI */}
      {activeTab === "materials" && (
        <div>
          {isOwner ? (
            <MaterialManager
              classroomId={classroom.id}
              initialMaterials={initialMaterials}
              sharedDatasets={initialDatasets}
              studyCases={studyCases}
            />
          ) : initialMaterials.length === 0 ? (
            <Card variant="white">
              <CardContent className="p-8 text-center space-y-2">
                <BookOpen size={28} className="mx-auto text-black/40" />
                <p className="font-black uppercase text-base">
                  Belum Ada Materi di Kelas Ini
                </p>
                <p className="text-xs text-black/65">
                  Dosen pengampu belum memublikasikan materi untuk kelas ini.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {initialMaterials.map((material) => (
                <Card key={material.id} variant="white" interactive>
                  <div className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="yellow">{material.topic}</Badge>
                        <Badge variant="soft-yellow">
                          {material.difficulty}
                        </Badge>
                        {(material.attachments?.length ?? 0) > 0 && (
                          <Badge
                            variant="outline"
                            className="inline-flex items-center gap-1"
                          >
                            <Paperclip size={11} />
                            {material.attachments?.length} Lampiran
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-black text-lg uppercase tracking-tight">
                        <Link
                          href={`/dashboard/learning/${material.id}`}
                          className="hover:underline"
                        >
                          {material.title}
                        </Link>
                      </h3>
                      <p className="text-xs md:text-sm text-black/70 line-clamp-2 max-w-3xl">
                        {stripMarkdownPreview(material.content)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        href={`/dashboard/learning/${material.id}`}
                        size="sm"
                        icon={<ArrowRight size={14} />}
                      >
                        Buka Materi
                      </Button>
                      <Button
                        href={buildMaterialPlaygroundUrl(material)}
                        size="sm"
                        variant="secondary"
                      >
                        Praktik di Playground
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DATASET KELAS */}
      {activeTab === "datasets" && (
        <div>
          {isOwner ? (
            <SharedDatasetManager
              classroomId={classroom.id}
              initialDatasets={initialDatasets}
            />
          ) : initialDatasets.length === 0 ? (
            <Card variant="white">
              <CardContent className="p-8 text-center space-y-2">
                <Database size={28} className="mx-auto text-black/40" />
                <p className="font-black uppercase text-base">
                  Belum Ada Dataset Kelas
                </p>
                <p className="text-xs text-black/65">
                  Dosen pengampu belum mengunggah dataset khusus untuk kelas ini.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {initialDatasets.map((ds) => (
                <Card key={ds.id} variant="white">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-black text-base uppercase">
                          {ds.title}
                        </h3>
                        <p className="font-mono text-[11px] text-black/60">
                          Oleh: {ds.createdByName}
                        </p>
                      </div>
                      <Badge variant="yellow">
                        {ds.tableNames.length} Tabel
                      </Badge>
                    </div>
                    {ds.description && (
                      <p className="text-xs text-black/75">{ds.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {ds.tableNames.map((tbl) => (
                        <span
                          key={tbl}
                          className="inline-flex items-center gap-1 font-mono text-[11px] font-bold bg-[#F7F7F2] border border-[#111111] px-2 py-0.5"
                        >
                          <Table size={11} /> {tbl}
                        </span>
                      ))}
                    </div>
                    <div className="pt-1">
                      <Button
                        href={`/dashboard/playground?sharedDataset=${encodeURIComponent(ds.id)}`}
                        size="sm"
                        icon={<ArrowRight size={14} />}
                      >
                        Buka di Playground
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ANGGOTA */}
      {activeTab === "members" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-black text-base uppercase border-b-2 border-[#111111] pb-1.5">
              Pengajar
            </h2>
            <div className="border-2 border-[#111111] bg-white p-4 shadow-[3px_3px_0_#111111] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#FFD600] border-2 border-[#111111] font-mono font-black text-sm flex items-center justify-center">
                  {classroom.teacherName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="font-black text-sm">{classroom.teacherName}</p>
                  <p className="font-mono text-[11px] text-black/60">
                    Dosen Pengampu
                  </p>
                </div>
              </div>
              <Badge variant="yellow">Dosen</Badge>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-black text-base uppercase border-b-2 border-[#111111] pb-1.5">
              Mahasiswa ({classroom.members.length})
            </h2>
            {classroom.members.length === 0 ? (
              <Card variant="white">
                <CardContent className="p-6 text-center text-sm text-black/70">
                  {isOwner
                    ? `Belum ada mahasiswa bergabung. Bagikan kode kelas "${classroom.joinCode}" kepada mahasiswa Anda.`
                    : "Belum ada mahasiswa lain di kelas ini."}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {classroom.members.map((member) => (
                  <div
                    key={member.id}
                    className="border-2 border-[#111111] bg-white p-4 shadow-[3px_3px_0_#111111] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 bg-[#F7F7F2] border-2 border-[#111111] font-mono font-black text-xs flex items-center justify-center shrink-0">
                        {member.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">
                          {member.name}
                        </p>
                        <p className="font-mono text-[11px] text-black/60 truncate">
                          {member.email} · Bergabung{" "}
                          {formatDate(member.joinedAt)}
                        </p>
                      </div>
                    </div>
                    {isOwner && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={removingUserId === member.userId}
                        onClick={() =>
                          handleRemoveMember(member.userId, member.name)
                        }
                        className="hover:bg-[#FF5A5F] hover:text-white"
                        icon={<UserMinus size={13} />}
                      >
                        {removingUserId === member.userId
                          ? "Memproses..."
                          : "Keluarkan"}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: AKTIVITAS & PROGRES (DOSEN ONLY) */}
      {activeTab === "monitoring" && isOwner && (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-black text-base uppercase border-b-2 border-[#111111] pb-1.5">
              Progres Belajar Mahasiswa ({initialProgress.length})
            </h2>
            {initialProgress.length === 0 ? (
              <Card variant="white">
                <CardContent className="p-6 text-center text-sm text-black/70">
                  Belum ada mahasiswa terdaftar di kelas ini untuk dipantau.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {initialProgress.map((p) => (
                  <Card key={p.id} variant="white">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-black text-sm">{p.studentName}</p>
                        <Badge variant="yellow">{p.progressPercent}%</Badge>
                      </div>
                      <div className="w-full h-3 bg-[#F7F7F2] border-2 border-[#111111]">
                        <div
                          className="h-full bg-[#00D084] transition-all"
                          style={{ width: `${p.progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between font-mono text-[11px] text-black/65">
                        <span>{p.successfulQueries} query sukses</span>
                        <span>{formatDate(p.latestActivity)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-black text-base uppercase border-b-2 border-[#111111] pb-1.5">
              Aktivitas Query Terbaru ({initialActivities.length})
            </h2>
            {initialActivities.length === 0 ? (
              <Card variant="white">
                <CardContent className="p-6 text-center text-sm text-black/70">
                  Belum ada aktivitas eksekusi kueri dari mahasiswa kelas ini.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {initialActivities.map((act) => (
                  <div
                    key={act.id}
                    className="border-2 border-[#111111] bg-white p-4 shadow-[3px_3px_0_#111111] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-black text-sm">
                          {act.studentName}
                        </span>{" "}
                        <span className="font-mono text-[11px] text-black/60">
                          ({act.email})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            act.status === "success" ? "success" : "error"
                          }
                        >
                          {act.status === "success" ? "Sukses" : "Error"}
                        </Badge>
                        <span className="font-mono text-[11px] text-black/60">
                          {formatDate(act.occurredAt)}
                        </span>
                      </div>
                    </div>
                    <pre className="p-2.5 bg-[#F7F7F2] border border-[#111111] font-mono text-xs overflow-x-auto">
                      {act.query}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Edit Classroom Modal (Owner only) */}
      {isEditOpen && isOwner && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border-4 border-[#111111] shadow-[8px_8px_0_#111111] p-6 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
              <h2 className="font-black text-lg uppercase">Edit Kelas</h2>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="p-1 border-2 border-[#111111] hover:bg-[#FFD600] cursor-pointer"
                aria-label="Tutup modal edit"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-mono text-xs font-bold uppercase">
                  Nama Kelas
                </label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  minLength={3}
                  maxLength={150}
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs font-bold uppercase">
                  Kode Mata Kuliah / Semester
                </label>
                <Input
                  value={editCourseCode}
                  onChange={(e) => setEditCourseCode(e.target.value)}
                  maxLength={60}
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs font-bold uppercase">
                  Deskripsi
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsEditOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isSavingEdit}>
                  {isSavingEdit ? (
                    <>
                      <Loader2 size={14} className="animate-spin mr-1" />
                      Menyimpan...
                    </>
                  ) : (
                    "Simpan"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
