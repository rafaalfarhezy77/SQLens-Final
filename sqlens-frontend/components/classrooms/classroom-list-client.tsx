"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Database,
  Loader2,
  LogIn,
  Plus,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ClassroomSummary } from "@/lib/api/contracts/classrooms";

interface ClassroomListClientProps {
  initialClassrooms: ClassroomSummary[];
  role: "mahasiswa" | "dosen";
}

export function ClassroomListClient({
  initialClassrooms,
  role,
}: ClassroomListClientProps) {
  const router = useRouter();
  const [classrooms, setClassrooms] =
    useState<ClassroomSummary[]>(initialClassrooms);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Create form (Dosen)
  const [name, setName] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [description, setDescription] = useState("");

  // Join form (Mahasiswa)
  const [joinCode, setJoinCode] = useState("");

  const isDosen = role === "dosen";

  function openModal() {
    setErrorMessage(null);
    setName("");
    setCourseCode("");
    setDescription("");
    setJoinCode("");
    setIsModalOpen(true);
  }

  async function handleCopyCode(cls: ClassroomSummary, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(cls.joinCode);
      setCopiedId(cls.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    if (name.trim().length < 3) {
      setErrorMessage("Nama kelas minimal 3 karakter.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          courseCode: courseCode.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMessage(data?.message || "Gagal membuat kelas baru.");
        return;
      }
      setClassrooms((prev) => [data, ...prev]);
      setIsModalOpen(false);
      router.push(`/dashboard/classrooms/${data.id}`);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setErrorMessage("Masukkan kode kelas yang valid (minimal 4 karakter).");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/classrooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: cleaned }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMessage(data?.message || "Gagal bergabung ke kelas.");
        return;
      }
      setClassrooms((prev) => [data, ...prev.filter((c) => c.id !== data.id)]);
      setIsModalOpen(false);
      router.push(`/dashboard/classrooms/${data.id}`);
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs font-bold uppercase text-black/60">
          {classrooms.length} Kelas{" "}
          {isDosen ? "yang Anda Ampu" : "yang Diikuti"}
        </p>
        <Button
          onClick={openModal}
          icon={isDosen ? <Plus size={16} /> : <LogIn size={16} />}
        >
          {isDosen ? "Buat Kelas" : "Gabung Kelas"}
        </Button>
      </div>

      {/* Classroom Cards Grid */}
      {classrooms.length === 0 ? (
        <Card variant="white">
          <CardContent className="p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto bg-[#FFD600] border-2 border-[#111111] shadow-[4px_4px_0_#111111] flex items-center justify-center">
              <Users size={26} />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-black uppercase text-[#111111]">
                {isDosen
                  ? "Belum Ada Kelas yang Dibuat"
                  : "Anda Belum Bergabung ke Kelas"}
              </h2>
              <p className="text-sm font-medium text-black/70 max-w-md mx-auto">
                {isDosen
                  ? "Buat kelas baru untuk mendapatkan kode kelas unik, membagikan materi & dataset SQL khusus kelas, dan memantau progres mahasiswa."
                  : "Minta kode kelas 6 karakter dari dosen Anda lalu klik 'Gabung Kelas' untuk mengakses materi dan dataset praktikum."}
              </p>
            </div>
            <Button
              onClick={openModal}
              icon={isDosen ? <Plus size={16} /> : <LogIn size={16} />}
            >
              {isDosen ? "Buat Kelas Pertama" : "Gabung Kelas Sekarang"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {classrooms.map((cls) => (
            <Link
              key={cls.id}
              href={`/dashboard/classrooms/${cls.id}`}
              className="block group"
            >
              <Card
                variant="white"
                interactive
                className="h-full flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5 space-y-3 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {cls.courseCode ? (
                        <Badge variant="yellow">{cls.courseCode}</Badge>
                      ) : (
                        <Badge variant="outline">Kelas</Badge>
                      )}
                    </div>
                    {isDosen && (
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(cls, e)}
                        title="Salin kode kelas"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold bg-[#F7F7F2] hover:bg-[#FFD600] border-2 border-[#111111] px-2 py-0.5 shadow-[2px_2px_0_#111111] cursor-pointer transition-colors"
                      >
                        {copiedId === cls.id ? (
                          <>
                            <Check size={11} /> Tersalin
                          </>
                        ) : (
                          <>
                            <Copy size={11} /> {cls.joinCode}
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div>
                    <h3 className="font-black text-lg uppercase tracking-tight text-[#111111] group-hover:underline">
                      {cls.name}
                    </h3>
                    <p className="font-mono text-[11px] font-bold text-black/60 mt-1">
                      Pengajar: {cls.teacherName}
                    </p>
                    {cls.description ? (
                      <p className="text-xs font-medium text-black/70 line-clamp-2 mt-2">
                        {cls.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="px-5 py-3 border-t-2 border-[#111111] bg-[#F7F7F2] flex items-center justify-between text-[11px] font-mono font-bold text-black/80">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1" title="Anggota">
                      <Users size={13} /> {cls.memberCount}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Materi">
                      <BookOpen size={13} /> {cls.materialCount}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Dataset Kelas">
                      <Database size={13} /> {cls.datasetCount}
                    </span>
                  </div>
                  <span className="text-black group-hover:translate-x-0.5 transition-transform">
                    Buka →
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Modal: Buat Kelas / Gabung Kelas */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="classroom-modal-title"
        >
          <div className="w-full max-w-md bg-white border-4 border-[#111111] shadow-[8px_8px_0_#111111] p-6 space-y-5">
            <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
              <h2
                id="classroom-modal-title"
                className="font-black text-lg uppercase tracking-tight"
              >
                {isDosen ? "Buat Kelas Baru" : "Gabung ke Kelas"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 border-2 border-[#111111] bg-white hover:bg-[#FFD600] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X size={16} />
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3 bg-red-50 border-2 border-[#FF5A5F] text-xs font-mono font-bold text-[#FF5A5F] flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {isDosen ? (
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label
                    htmlFor="cls-name"
                    className="block font-mono text-xs font-bold uppercase"
                  >
                    Nama Kelas <span className="text-[#FF5A5F]">*</span>
                  </label>
                  <Input
                    id="cls-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="mis. Basis Data Kelas A"
                    required
                    minLength={3}
                    maxLength={150}
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="cls-code"
                    className="block font-mono text-xs font-bold uppercase"
                  >
                    Kode Mata Kuliah / Semester
                  </label>
                  <Input
                    id="cls-code"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="mis. IF201-2026"
                    maxLength={60}
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="cls-desc"
                    className="block font-mono text-xs font-bold uppercase"
                  >
                    Deskripsi Singkat
                  </label>
                  <textarea
                    id="cls-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan jadwal, tujuan, atau aturan praktikum kelas ini..."
                    rows={3}
                    maxLength={1000}
                    className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setIsModalOpen(false)}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin mr-1" />
                        Membuat...
                      </>
                    ) : (
                      "Buat Kelas"
                    )}
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleJoinSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="cls-join-code"
                    className="block font-mono text-xs font-bold uppercase"
                  >
                    Kode Kelas <span className="text-[#FF5A5F]">*</span>
                  </label>
                  <Input
                    id="cls-join-code"
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(e.target.value.toUpperCase().slice(0, 12))
                    }
                    placeholder="Contoh: SQL7K9"
                    className="font-mono text-base tracking-widest uppercase"
                    required
                    minLength={4}
                    maxLength={12}
                  />
                  <p className="text-[11px] font-medium text-black/60">
                    Masukkan kode 6 karakter yang dibagikan oleh dosen pengampu
                    kelas Anda.
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setIsModalOpen(false)}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin mr-1" />
                        Bergabung...
                      </>
                    ) : (
                      "Gabung Kelas"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
