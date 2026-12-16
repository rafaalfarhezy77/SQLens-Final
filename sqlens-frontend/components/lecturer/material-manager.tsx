"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Material } from "@/lib/api/contracts/lecturer";

const DEFAULT_TOPIC = "SQL";
const DEFAULT_DIFFICULTY: Material["difficulty"] = "Dasar";
const DEFAULT_STATUS: Material["status"] = "draft";
const DEFAULT_CONTENT = "Materi pembelajaran SQL yang dibuat dosen.";
const DEFAULT_SAMPLE_SQL = "SELECT * FROM students;";

export function MaterialManager({
  initialMaterials,
}: {
  initialMaterials: Material[];
}) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState(DEFAULT_TOPIC);
  const [difficulty, setDifficulty] =
    useState<Material["difficulty"]>(DEFAULT_DIFFICULTY);
  const [status, setStatus] = useState<Material["status"]>(DEFAULT_STATUS);
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [sampleSql, setSampleSql] = useState(DEFAULT_SAMPLE_SQL);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setMaterials(initialMaterials);
  }, [initialMaterials]);

  function resetForm() {
    setTitle("");
    setTopic(DEFAULT_TOPIC);
    setDifficulty(DEFAULT_DIFFICULTY);
    setStatus(DEFAULT_STATUS);
    setContent(DEFAULT_CONTENT);
    setSampleSql(DEFAULT_SAMPLE_SQL);
    setEditingId(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedTitle = title.trim();
    const trimmedTopic = topic.trim();
    const trimmedContent = content.trim();
    const trimmedSampleSql = sampleSql.trim();

    if (trimmedTitle.length < 3) {
      setError("Judul minimal 3 karakter.");
      return;
    }
    if (trimmedTopic.length < 2) {
      setError("Topik minimal 2 karakter.");
      return;
    }
    if (trimmedContent.length < 5) {
      setError("Konten materi minimal 5 karakter.");
      return;
    }
    if (trimmedSampleSql.length < 6) {
      setError("Contoh SQL minimal 6 karakter.");
      return;
    }

    const payload = {
      title: trimmedTitle,
      topic: trimmedTopic,
      difficulty,
      content: trimmedContent,
      sampleSql: trimmedSampleSql,
      status,
    };

    setIsSubmitting(true);
    try {
      if (editingId) {
        const res = await fetch(
          `/api/learning-modules/${encodeURIComponent(editingId)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        const body = (await res.json().catch(() => null)) as
          | Material
          | { message?: string }
          | null;

        if (!res.ok || !body || !("id" in body)) {
          const msg =
            body && "message" in body && typeof body.message === "string"
              ? body.message
              : "Gagal memperbarui materi pembelajaran.";
          setError(msg);
          return;
        }

        setMaterials((current) =>
          current.map((item) => (item.id === editingId ? body : item)),
        );
        resetForm();
        setNotice("Materi berhasil diperbarui di database.");
      } else {
        const res = await fetch("/api/learning-modules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const body = (await res.json().catch(() => null)) as
          | Material
          | { message?: string }
          | null;

        if (!res.ok || !body || !("id" in body)) {
          const msg =
            body && "message" in body && typeof body.message === "string"
              ? body.message
              : "Gagal menyimpan materi pembelajaran.";
          setError(msg);
          return;
        }

        setMaterials((current) => [body, ...current]);
        resetForm();
        setNotice("Materi berhasil disimpan ke database.");
      }
    } catch {
      setError("Terjadi kesalahan jaringan saat menghubungi server.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleTogglePublish(material: Material) {
    setError(null);
    setNotice(null);
    setBusyId(material.id);
    const nextStatus: Material["status"] =
      material.status === "published" ? "draft" : "published";

    try {
      const res = await fetch(
        `/api/learning-modules/${encodeURIComponent(material.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const body = (await res.json().catch(() => null)) as
        | Material
        | { message?: string }
        | null;

      if (!res.ok || !body || !("id" in body)) {
        const msg =
          body && "message" in body && typeof body.message === "string"
            ? body.message
            : "Gagal mengubah status publikasi materi.";
        setError(msg);
        return;
      }

      setMaterials((current) =>
        current.map((item) => (item.id === material.id ? body : item)),
      );
      setNotice(
        nextStatus === "published"
          ? "Materi berhasil dipublikasikan ke mahasiswa."
          : "Materi dikembalikan ke status draft.",
      );
    } catch {
      setError("Terjadi kesalahan jaringan saat mengubah status materi.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(materialId: string) {
    setError(null);
    setNotice(null);
    setBusyId(materialId);

    try {
      const res = await fetch(
        `/api/learning-modules/${encodeURIComponent(materialId)}`,
        {
          method: "DELETE",
        },
      );
      if (!res.ok && res.status !== 204) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(body?.message || "Gagal menghapus materi pembelajaran.");
        return;
      }

      setMaterials((current) =>
        current.filter((item) => item.id !== materialId),
      );
      if (editingId === materialId) {
        resetForm();
      }
      setNotice("Materi berhasil dihapus dari database.");
    } catch {
      setError("Terjadi kesalahan jaringan saat menghapus materi.");
    } finally {
      setBusyId(null);
    }
  }

  function startEditing(material: Material) {
    setError(null);
    setNotice(null);
    setEditingId(material.id);
    setTitle(material.title);
    setTopic(material.topic);
    setDifficulty(material.difficulty);
    setStatus(material.status);
    setContent(material.content);
    setSampleSql(material.sampleSql);
  }

  return (
    <section aria-labelledby="materials-heading" className="space-y-6">
      <div className="border-2 border-[#111111] bg-[#FFF3A3] p-4 shadow-[3px_3px_0_#111111]">
        <p className="font-mono text-xs font-bold text-[#111111]">
          PENGELOLAAN MATERI — Terhubung ke Endpoint BFF &amp; Database
          PostgreSQL.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111] space-y-4"
      >
        <h2
          id="materials-heading"
          className="font-black uppercase text-base tracking-tight text-[#111111]"
        >
          {editingId ? "Edit Materi / Latihan" : "Buat Materi / Latihan"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="material-title"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
            >
              Judul *
            </label>
            <Input
              id="material-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Contoh: Pengenalan INNER JOIN"
              aria-invalid={Boolean(error)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="material-topic"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
            >
              Topik *
            </label>
            <Input
              id="material-topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Contoh: JOIN, WHERE, Agregasi"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="material-difficulty"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
            >
              Tingkat Kesulitan
            </label>
            <select
              id="material-difficulty"
              value={difficulty}
              onChange={(event) =>
                setDifficulty(event.target.value as Material["difficulty"])
              }
              className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 font-mono text-xs text-[#111111] focus:bg-white focus:outline-none"
            >
              <option value="Dasar">Dasar</option>
              <option value="Menengah">Menengah</option>
              <option value="Lanjut">Lanjut</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="material-status"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
            >
              Status Publikasi
            </label>
            <select
              id="material-status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as Material["status"])
              }
              className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 font-mono text-xs text-[#111111] focus:bg-white focus:outline-none"
            >
              <option value="draft">Draft (Hanya Dosen)</option>
              <option value="published">Published (Tampil ke Mahasiswa)</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="material-content"
            className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
          >
            Ringkasan / Konten Materi *
          </label>
          <textarea
            id="material-content"
            rows={3}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="w-full p-2.5 text-xs font-mono border-2 border-[#111111] bg-[#F7F7F2] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="material-sample-sql"
            className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
          >
            Contoh Query SQL *
          </label>
          <textarea
            id="material-sample-sql"
            rows={3}
            spellCheck={false}
            value={sampleSql}
            onChange={(event) => setSampleSql(event.target.value)}
            className="w-full p-2.5 text-xs font-mono bg-[#181818] text-[#00D084] border-2 border-[#111111] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {isSubmitting
              ? "Menyimpan..."
              : editingId
                ? "Simpan Perubahan"
                : "Simpan Materi"}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetForm}
              disabled={isSubmitting}
            >
              Batal Edit
            </Button>
          ) : null}
        </div>

        {error ? (
          <p
            role="alert"
            className="p-3 bg-red-50 border-2 border-[#ef4444] text-xs font-mono font-bold text-[#ef4444] shadow-[2px_2px_0_#ef4444]"
          >
            {error}
          </p>
        ) : null}
        {notice ? (
          <p
            role="status"
            className="p-3 bg-[#FFF3A3] border-2 border-[#111111] text-xs font-mono font-medium shadow-[2px_2px_0_#111111]"
          >
            {notice}
          </p>
        ) : null}
      </form>

      <div className="space-y-4">
        {materials.length === 0 ? (
          <p className="font-mono text-xs text-black/60 p-4 border-2 border-dashed border-black/30 text-center">
            Belum ada materi.
          </p>
        ) : (
          materials.map((material) => {
            const isBusy = busyId === material.id;
            return (
              <article
                key={material.id}
                className="border-2 border-[#111111] bg-white p-5 shadow-[3px_3px_0_#111111] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black text-base text-[#111111]">
                    {material.title}
                  </h3>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 border border-[#111111] uppercase ${
                      material.status === "published"
                        ? "bg-[#D4F4DD] text-[#006633]"
                        : "bg-[#FFD600] text-[#111111]"
                    }`}
                  >
                    {material.status}
                  </span>
                </div>
                <p className="text-xs font-mono text-black/70">
                  {material.topic} · {material.difficulty}
                </p>
                <p className="text-xs text-black/80">{material.content}</p>
                <pre className="overflow-x-auto border-2 border-[#111111] bg-[#F7F7F2] p-3 text-xs font-mono text-[#111111] shadow-[2px_2px_0_#111111]">
                  {material.sampleSql}
                </pre>
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => startEditing(material)}
                  >
                    Edit Materi
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => handleTogglePublish(material)}
                  >
                    {material.status === "published"
                      ? "Jadikan Draft"
                      : "Publikasikan"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => handleDelete(material.id)}
                  >
                    Hapus Materi
                  </Button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
