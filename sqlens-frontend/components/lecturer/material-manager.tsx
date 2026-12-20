"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  FileText,
  FileUp,
  Loader2,
  Paperclip,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MarkdownContent,
  stripMarkdownPreview,
} from "@/components/learning/markdown-content";
import type {
  Material,
  MaterialAttachment,
  MaterialDatasetType,
} from "@/lib/api/contracts/lecturer";
import type { SharedDataset } from "@/lib/api/contracts/shared-datasets";
import type { StudyCaseSummary } from "@/lib/api/contracts/study-cases";
import type {
  QueryExecutionResponse,
  QueryExecutionSuccessResponse,
} from "@/lib/api/contracts/query-execution";
import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  MAX_ATTACHMENTS_PER_MATERIAL,
  MAX_ATTACHMENT_BYTES,
  formatFileSize,
  getAttachmentExtensionLabel,
} from "@/lib/learning/material-links";

const DEFAULT_TOPIC = "SQL";
const DEFAULT_DIFFICULTY: Material["difficulty"] = "Dasar";
const DEFAULT_STATUS: Material["status"] = "draft";
const DEFAULT_CONTENT = "Materi pembelajaran SQL yang dibuat dosen.";
const DEFAULT_SAMPLE_SQL = "SELECT * FROM students;";

const MARKDOWN_TEMPLATES = {
  concept: `## Tujuan Pembelajaran
- Memahami konsep utama klausa SQL yang dibahas.
- Mampu menulis kueri yang benar dan efisien.

## Penjelasan Konsep
Tuliskan penjelasan ringkas mengenai cara kerja perintah SQL beserta konteks penggunaannya.

## Sintaks Dasar
\`\`\`sql
SELECT kolom1, kolom2
FROM nama_tabel
WHERE kondisi;
\`\`\`

## Ringkasan Perbandingan
| Klausa | Fungsi |
| --- | --- |
| SELECT | Memilih kolom output |
| WHERE | Memfilter baris data |

> **Tips:** Selalu periksa kembali urutan eksekusi logis SQL (\`FROM\` → \`WHERE\` → \`SELECT\`).`,
  caseStudy: `## Latar Belakang Studi Kasus
Jelaskan skenario bisnis atau tugas praktikum yang harus diselesaikan mahasiswa.

## Instruksi Tugas
1. Pelajari skema tabel pada dataset yang tertaut.
2. Buat kueri sesuai pertanyaan analisis di bawah ini.
3. Bandingkan hasil output dengan ekspektasi.

## Pertanyaan Latihan
- Tampilkan seluruh data yang memenuhi kriteria utama.
- Kelompokkan hasil dan hitung jumlah baris per kategori.

## Contoh Awal
\`\`\`sql
SELECT *
FROM students
LIMIT 10;
\`\`\``,
} as const;

type EditorMode = "write" | "preview" | "split";

interface SqlTestState {
  status: "success" | "error";
  data?: QueryExecutionSuccessResponse;
  message?: string;
  hint?: string;
}

function encodeLinkedDataset(
  datasetType?: MaterialDatasetType | null,
  datasetId?: string | null,
): string {
  if (datasetType && datasetId) {
    return `${datasetType}:${datasetId}`;
  }
  return "";
}

function decodeLinkedDataset(value: string): {
  datasetType: MaterialDatasetType | null;
  datasetId: string | null;
} {
  if (!value) {
    return { datasetType: null, datasetId: null };
  }
  const colonIdx = value.indexOf(":");
  if (colonIdx === -1) {
    return { datasetType: null, datasetId: null };
  }
  const type = value.slice(0, colonIdx);
  const id = value.slice(colonIdx + 1).trim();
  if ((type === "shared" || type === "study_case") && id) {
    return { datasetType: type, datasetId: id };
  }
  return { datasetType: null, datasetId: null };
}

function deriveTitleFromMarkdown(fileName: string, markdown: string): string {
  const headingMatch = /^#\s+(.+)$/m.exec(markdown);
  if (headingMatch?.[1]) {
    return headingMatch[1].trim().slice(0, 255);
  }
  return fileName
    .replace(/\.(md|markdown|txt)$/i, "")
    .replace(/[-_]+/g, " ")
    .trim()
    .slice(0, 255);
}

export function MaterialManager({
  initialMaterials,
  sharedDatasets = [],
  studyCases = [],
  classroomId,
}: {
  initialMaterials: Material[];
  sharedDatasets?: SharedDataset[];
  studyCases?: StudyCaseSummary[];
  classroomId?: string;
}) {
  const [materials, setMaterials] = useState(initialMaterials);
  const [isFormOpen, setIsFormOpen] = useState(initialMaterials.length === 0);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState(DEFAULT_TOPIC);
  const [difficulty, setDifficulty] =
    useState<Material["difficulty"]>(DEFAULT_DIFFICULTY);
  const [status, setStatus] = useState<Material["status"]>(DEFAULT_STATUS);
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [sampleSql, setSampleSql] = useState(DEFAULT_SAMPLE_SQL);
  const [linkedDataset, setLinkedDataset] = useState("");
  const [editorMode, setEditorMode] = useState<EditorMode>("write");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingAttachments, setExistingAttachments] = useState<
    MaterialAttachment[]
  >([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTestingSql, setIsTestingSql] = useState(false);
  const [sqlTestResult, setSqlTestResult] = useState<SqlTestState | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<
    string | null
  >(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Material["status"]>(
    "all",
  );
  const [difficultyFilter, setDifficultyFilter] = useState<
    "all" | Material["difficulty"]
  >("all");

  const formRef = useRef<HTMLFormElement | null>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const markdownImportInputRef = useRef<HTMLInputElement | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMaterials(initialMaterials);
  }, [initialMaterials]);

  const datasetLabelByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const ds of sharedDatasets) {
      map.set(`shared:${ds.id}`, `Dataset: ${ds.title}`);
    }
    for (const sc of studyCases) {
      map.set(`study_case:${sc.id}`, `Studi Kasus: ${sc.title}`);
    }
    return map;
  }, [sharedDatasets, studyCases]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (difficultyFilter !== "all" && item.difficulty !== difficultyFilter)
        return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [materials, searchQuery, statusFilter, difficultyFilter]);

  function resetForm(closeForm = false) {
    setTitle("");
    setTopic(DEFAULT_TOPIC);
    setDifficulty(DEFAULT_DIFFICULTY);
    setStatus(DEFAULT_STATUS);
    setContent(DEFAULT_CONTENT);
    setSampleSql(DEFAULT_SAMPLE_SQL);
    setLinkedDataset("");
    setEditorMode("write");
    setEditingId(null);
    setExistingAttachments([]);
    setPendingFiles([]);
    setSqlTestResult(null);
    if (attachmentInputRef.current) {
      attachmentInputRef.current.value = "";
    }
    if (closeForm) {
      setIsFormOpen(false);
    }
  }

  function openNewForm() {
    setError(null);
    setNotice(null);
    resetForm(false);
    setIsFormOpen(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function insertMarkdown(
    prefix: string,
    suffix = "",
    placeholder = "teks",
    block = false,
  ) {
    const el = contentTextareaRef.current;
    if (!el) {
      setContent((curr) => `${curr}${block ? "\n\n" : " "}${prefix}${placeholder}${suffix}`);
      return;
    }

    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const needsLeadingNewline =
      block && start > 0 && content[start - 1] !== "\n";
    const lead = needsLeadingNewline ? "\n\n" : "";
    const replacement = `${lead}${prefix}${selected}${suffix}`;
    const nextValue = content.slice(0, start) + replacement + content.slice(end);
    setContent(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + lead.length + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  function applyTemplate(kind: keyof typeof MARKDOWN_TEMPLATES) {
    setError(null);
    setContent(MARKDOWN_TEMPLATES[kind]);
    setEditorMode("write");
    setNotice(
      kind === "concept"
        ? "Template Materi Konsep & Sintaks diterapkan."
        : "Template Studi Kasus Praktikum diterapkan.",
    );
  }

  async function handleImportMarkdown(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    setError(null);
    setNotice(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".md") &&
      !lower.endsWith(".markdown") &&
      !lower.endsWith(".txt")
    ) {
      setError("File impor harus berformat .md, .markdown, atau .txt.");
      event.target.value = "";
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setError("Isi file Markdown/teks kosong.");
        event.target.value = "";
        return;
      }
      setContent(text);
      if (!title.trim()) {
        const derived = deriveTitleFromMarkdown(file.name, text);
        if (derived.length >= 3) {
          setTitle(derived);
        }
      }
      setNotice(`Berhasil mengimpor konten dari ${file.name}.`);
    } catch {
      setError("Gagal membaca file impor.");
    } finally {
      event.target.value = "";
    }
  }

  function handleStageAttachments(event: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    if (!event.target.files) return;
    const selected = Array.from(event.target.files);
    const remainingSlots =
      MAX_ATTACHMENTS_PER_MATERIAL -
      existingAttachments.length -
      pendingFiles.length;

    if (selected.length > remainingSlots) {
      setError(
        `Maksimal ${MAX_ATTACHMENTS_PER_MATERIAL} lampiran per materi (sisa slot: ${Math.max(0, remainingSlots)}).`,
      );
      event.target.value = "";
      return;
    }

    for (const file of selected) {
      const lower = file.name.toLowerCase();
      const allowed = ALLOWED_ATTACHMENT_EXTENSIONS.some((ext) =>
        lower.endsWith(ext),
      );
      if (!allowed) {
        setError(
          `File "${file.name}" tidak didukung. Gunakan PDF, DOCX, atau PPTX.`,
        );
        event.target.value = "";
        return;
      }
      if (file.size <= 0) {
        setError(`File "${file.name}" kosong.`);
        event.target.value = "";
        return;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setError(
          `File "${file.name}" melebihi batas maksimal 10 MB (${formatFileSize(file.size)}).`,
        );
        event.target.value = "";
        return;
      }
    }

    setPendingFiles((prev) => [...prev, ...selected]);
    event.target.value = "";
  }

  async function handleDeleteExistingAttachment(attachmentId: string) {
    if (!editingId) return;
    setError(null);
    setNotice(null);
    setDeletingAttachmentId(attachmentId);
    try {
      const res = await fetch(
        `/api/learning-modules/${encodeURIComponent(editingId)}/attachments/${encodeURIComponent(attachmentId)}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(body?.message || "Gagal menghapus lampiran.");
        return;
      }

      setExistingAttachments((prev) =>
        prev.filter((att) => att.id !== attachmentId),
      );
      setMaterials((current) =>
        current.map((item) =>
          item.id === editingId
            ? {
                ...item,
                attachments: (item.attachments ?? []).filter(
                  (att) => att.id !== attachmentId,
                ),
              }
            : item,
        ),
      );
      setNotice("Lampiran berhasil dihapus.");
    } catch {
      setError("Terjadi kesalahan jaringan saat menghapus lampiran.");
    } finally {
      setDeletingAttachmentId(null);
    }
  }

  async function handleTestSql() {
    setError(null);
    setSqlTestResult(null);
    const trimmedSql = sampleSql.trim();
    if (trimmedSql.length < 5) {
      setSqlTestResult({
        status: "error",
        message: "Contoh Query SQL minimal 5 karakter untuk diuji.",
      });
      return;
    }

    const { datasetType, datasetId } = decodeLinkedDataset(linkedDataset);
    const requestBody: {
      query: string;
      sharedDatasetId?: string;
      studyCaseId?: string;
    } = { query: trimmedSql };
    if (datasetType === "shared" && datasetId) {
      requestBody.sharedDatasetId = datasetId;
    } else if (datasetType === "study_case" && datasetId) {
      requestBody.studyCaseId = datasetId;
    }

    setIsTestingSql(true);
    try {
      const res = await fetch("/api/query-executions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const body = (await res.json().catch(() => null)) as
        | QueryExecutionResponse
        | { message?: string; hint?: string }
        | null;

      if (body && "status" in body && body.status === "success") {
        setSqlTestResult({ status: "success", data: body });
        return;
      }
      if (body && "status" in body && body.status === "error") {
        setSqlTestResult({
          status: "error",
          message: body.error.message,
          hint: body.error.hint ?? undefined,
        });
        return;
      }
      setSqlTestResult({
        status: "error",
        message:
          body && "message" in body && typeof body.message === "string"
            ? body.message
            : "Gagal menjalankan uji query SQL.",
      });
    } catch {
      setSqlTestResult({
        status: "error",
        message: "Terjadi kesalahan jaringan saat menguji query SQL.",
      });
    } finally {
      setIsTestingSql(false);
    }
  }

  async function uploadPendingAttachments(
    materialId: string,
    files: File[],
  ): Promise<{ uploaded: MaterialAttachment[]; failedMessages: string[] }> {
    const uploaded: MaterialAttachment[] = [];
    const failedMessages: string[] = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);
      try {
        const res = await fetch(
          `/api/learning-modules/${encodeURIComponent(materialId)}/attachments`,
          {
            method: "POST",
            body: formData,
          },
        );
        const body = (await res.json().catch(() => null)) as
          | MaterialAttachment
          | { message?: string }
          | null;

        if (res.ok && body && "id" in body) {
          uploaded.push(body);
        } else {
          const msg =
            body && "message" in body && typeof body.message === "string"
              ? body.message
              : `Gagal mengunggah ${file.name}.`;
          failedMessages.push(`${file.name}: ${msg}`);
        }
      } catch {
        failedMessages.push(`${file.name}: Kesalahan jaringan.`);
      }
    }

    return { uploaded, failedMessages };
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

    const { datasetType, datasetId } = decodeLinkedDataset(linkedDataset);
    const payload = {
      title: trimmedTitle,
      topic: trimmedTopic,
      difficulty,
      content: trimmedContent,
      sampleSql: trimmedSampleSql,
      status,
      datasetType,
      datasetId,
      ...(!editingId && classroomId ? { classroomId } : {}),
    };

    const filesToUpload = [...pendingFiles];
    setIsSubmitting(true);
    try {
      const targetUrl = editingId
        ? `/api/learning-modules/${encodeURIComponent(editingId)}`
        : "/api/learning-modules";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(targetUrl, {
        method,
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
            : editingId
              ? "Gagal memperbarui materi pembelajaran."
              : "Gagal menyimpan materi pembelajaran.";
        setError(msg);
        return;
      }

      let savedMaterial: Material = body;
      let uploadWarning: string | null = null;
      if (filesToUpload.length > 0) {
        const { uploaded, failedMessages } = await uploadPendingAttachments(
          savedMaterial.id,
          filesToUpload,
        );
        if (uploaded.length > 0) {
          savedMaterial = {
            ...savedMaterial,
            attachments: [...(savedMaterial.attachments ?? []), ...uploaded],
          };
        }
        if (failedMessages.length > 0) {
          uploadWarning = `Sebagian lampiran gagal diunggah: ${failedMessages.join("; ")}`;
        }
      }

      if (editingId) {
        setMaterials((current) =>
          current.map((item) =>
            item.id === editingId ? savedMaterial : item,
          ),
        );
      } else {
        setMaterials((current) => [savedMaterial, ...current]);
      }

      if (uploadWarning) {
        setError(uploadWarning);
        setEditingId(savedMaterial.id);
        setExistingAttachments(savedMaterial.attachments ?? []);
        setPendingFiles([]);
        setNotice(
          editingId
            ? "Perubahan materi tersimpan, periksa lampiran yang gagal."
            : "Materi tersimpan, periksa lampiran yang gagal.",
        );
      } else {
        resetForm(true);
        setNotice(
          editingId
            ? "Materi berhasil diperbarui di database."
            : filesToUpload.length > 0
              ? `Materi dan ${filesToUpload.length} lampiran berhasil disimpan ke database.`
              : "Materi berhasil disimpan ke database.",
        );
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
      setConfirmDeleteId(null);
      if (editingId === materialId) {
        resetForm(true);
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
    setConfirmDeleteId(null);
    setEditingId(material.id);
    setTitle(material.title);
    setTopic(material.topic);
    setDifficulty(material.difficulty);
    setStatus(material.status);
    setContent(material.content);
    setSampleSql(material.sampleSql);
    setLinkedDataset(
      encodeLinkedDataset(material.datasetType, material.datasetId),
    );
    setExistingAttachments(material.attachments ?? []);
    setPendingFiles([]);
    setSqlTestResult(null);
    setEditorMode("write");
    setIsFormOpen(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function duplicateMaterial(material: Material) {
    setError(null);
    setConfirmDeleteId(null);
    setEditingId(null);
    const copiedTitle = `${material.title} (Salinan)`.slice(0, 255);
    setTitle(copiedTitle);
    setTopic(material.topic);
    setDifficulty(material.difficulty);
    setStatus("draft");
    setContent(material.content);
    setSampleSql(material.sampleSql);
    setLinkedDataset(
      encodeLinkedDataset(material.datasetType, material.datasetId),
    );
    setExistingAttachments([]);
    setPendingFiles([]);
    setSqlTestResult(null);
    setEditorMode("write");
    setIsFormOpen(true);
    setNotice(
      material.attachments && material.attachments.length > 0
        ? "Materi disalin sebagai draft baru. Lampiran file perlu diunggah ulang jika diperlukan."
        : "Materi disalin ke form sebagai draft baru.",
    );
    setTimeout(() => {
      formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }, 0);
  }

  const remainingAttachmentSlots = Math.max(
    0,
    MAX_ATTACHMENTS_PER_MATERIAL -
      existingAttachments.length -
      pendingFiles.length,
  );

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    difficultyFilter !== "all";

  return (
    <section aria-labelledby="materials-heading" className="space-y-6">
      <div className="border-2 border-[#111111] bg-[#FFF3A3] p-4 shadow-[3px_3px_0_#111111] flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-bold text-[#111111]">
            PENGELOLAAN MATERI ({materials.length}) — Editor Markdown, Lampiran
            PDF/DOCX/PPTX &amp; Uji SQL.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={isFormOpen ? () => resetForm(true) : openNewForm}
          icon={isFormOpen ? <X size={14} /> : <Plus size={14} />}
        >
          {isFormOpen ? "Tutup Form" : "Buat Materi Baru"}
        </Button>
      </div>

      {error ? (
        <p
          role="alert"
          className="p-3 bg-red-50 border-2 border-[#ef4444] text-xs font-mono font-bold text-[#ef4444] shadow-[2px_2px_0_#ef4444] flex items-center gap-2"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="p-3 bg-[#FFF3A3] border-2 border-[#111111] text-xs font-mono font-medium shadow-[2px_2px_0_#111111] flex items-center gap-2"
        >
          <CheckCircle2 size={15} className="shrink-0 text-[#006633]" />
          <span>{notice}</span>
        </p>
      ) : null}

      {isFormOpen ? (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="border-2 border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] pb-3">
            <h2
              id="materials-heading"
              className="font-black uppercase text-base tracking-tight text-[#111111]"
            >
              {editingId ? "Edit Materi / Latihan" : "Buat Materi / Latihan"}
            </h2>
            <button
              type="button"
              onClick={() => resetForm(true)}
              className="text-xs font-mono font-bold underline text-black/70 hover:text-black cursor-pointer"
            >
              Batal &amp; Tutup
            </button>
          </div>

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
                <option value="published">
                  Published (Tampil ke Mahasiswa)
                </option>
              </select>
            </div>
          </div>

          {/* Linked Dataset Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="material-linked-dataset"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] flex items-center gap-1.5"
            >
              <Database size={13} />
              <span>Dataset / Studi Kasus Tertaut (Opsional)</span>
            </label>
            <select
              id="material-linked-dataset"
              value={linkedDataset}
              onChange={(event) => {
                setLinkedDataset(event.target.value);
                setSqlTestResult(null);
              }}
              className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 font-mono text-xs text-[#111111] focus:bg-white focus:outline-none"
            >
              <option value="">Default Playground (Akademik)</option>
              {sharedDatasets.length > 0 ? (
                <optgroup label="Dataset Kelas (Shared)">
                  {sharedDatasets.map((ds) => (
                    <option key={ds.id} value={`shared:${ds.id}`}>
                      {ds.title}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {studyCases.length > 0 ? (
                <optgroup label="Studi Kasus Bawaan">
                  {studyCases.map((sc) => (
                    <option key={sc.id} value={`study_case:${sc.id}`}>
                      {sc.title}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </select>
            <p className="text-[11px] font-mono text-black/60">
              Saat mahasiswa menekan &quot;Coba di Playground&quot;, dataset ini
              otomatis dimuat.
            </p>
          </div>

          {/* Hybrid Markdown Editor */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="material-content"
                className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
              >
                Konten Materi (Markdown) *
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyTemplate("concept")}
                  className="border border-[#111111] bg-[#FFF3A3] px-2 py-1 font-mono text-[10px] font-bold hover:bg-[#FFD600] cursor-pointer"
                >
                  Template Konsep
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate("caseStudy")}
                  className="border border-[#111111] bg-[#FFF3A3] px-2 py-1 font-mono text-[10px] font-bold hover:bg-[#FFD600] cursor-pointer"
                >
                  Template Studi Kasus
                </button>
                <button
                  type="button"
                  onClick={() => markdownImportInputRef.current?.click()}
                  className="border border-[#111111] bg-white px-2 py-1 font-mono text-[10px] font-bold hover:bg-[#F7F7F2] inline-flex items-center gap-1 cursor-pointer"
                >
                  <FileUp size={12} />
                  <span>Impor .md/.txt</span>
                </button>
                <input
                  ref={markdownImportInputRef}
                  type="file"
                  accept=".md,.markdown,.txt"
                  onChange={handleImportMarkdown}
                  className="hidden"
                  aria-label="Impor file Markdown atau teks"
                />
              </div>
            </div>

            {/* Editor Mode & Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-[#111111] bg-[#F7F7F2] p-2">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  {
                    label: "H2",
                    title: "Heading 2",
                    action: () => insertMarkdown("## ", "", "Subjudul", true),
                  },
                  {
                    label: "H3",
                    title: "Heading 3",
                    action: () => insertMarkdown("### ", "", "Poin", true),
                  },
                  {
                    label: "B",
                    title: "Tebal",
                    action: () => insertMarkdown("**", "**", "teks tebal"),
                  },
                  {
                    label: "I",
                    title: "Miring",
                    action: () => insertMarkdown("*", "*", "teks miring"),
                  },
                  {
                    label: "• List",
                    title: "Bullet list",
                    action: () => insertMarkdown("- ", "", "Item daftar", true),
                  },
                  {
                    label: "1. List",
                    title: "Numbered list",
                    action: () =>
                      insertMarkdown("1. ", "", "Langkah pertama", true),
                  },
                  {
                    label: "`code`",
                    title: "Inline code",
                    action: () => insertMarkdown("`", "`", "SELECT"),
                  },
                  {
                    label: "Blok SQL",
                    title: "Blok kode SQL",
                    action: () =>
                      insertMarkdown(
                        "```sql\n",
                        "\n```",
                        "SELECT * FROM students;",
                        true,
                      ),
                  },
                  {
                    label: "Tabel",
                    title: "Tabel Markdown",
                    action: () =>
                      insertMarkdown(
                        "| Kolom A | Kolom B |\n| --- | --- |\n| ",
                        " | Nilai B |",
                        "Nilai A",
                        true,
                      ),
                  },
                ].map((tool) => (
                  <button
                    key={tool.label}
                    type="button"
                    title={tool.title}
                    onClick={tool.action}
                    className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[11px] font-bold hover:bg-[#FFD600] cursor-pointer"
                  >
                    {tool.label}
                  </button>
                ))}
              </div>

              <div
                className="flex border border-[#111111] bg-white"
                role="tablist"
                aria-label="Mode editor Markdown"
              >
                {(
                  [
                    ["write", "Tulis"],
                    ["preview", "Preview"],
                    ["split", "Split"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={editorMode === mode}
                    onClick={() => setEditorMode(mode)}
                    className={`px-2.5 py-0.5 font-mono text-[11px] font-bold cursor-pointer ${
                      editorMode === mode
                        ? "bg-[#111111] text-[#FFD600]"
                        : "bg-white text-[#111111] hover:bg-[#F7F7F2]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={
                editorMode === "split"
                  ? "grid grid-cols-1 lg:grid-cols-2 gap-3"
                  : ""
              }
            >
              {editorMode !== "preview" ? (
                <textarea
                  ref={contentTextareaRef}
                  id="material-content"
                  rows={10}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Tulis materi dalam format Markdown atau plain text..."
                  className="w-full p-3 text-xs font-mono border-2 border-[#111111] bg-[#F7F7F2] focus:bg-white focus:outline-none leading-relaxed"
                />
              ) : null}

              {editorMode !== "write" ? (
                <section
                  aria-label="Pratinjau materi Markdown"
                  className="min-h-[220px] border-2 border-[#111111] bg-[#FFFFFF] p-4 overflow-y-auto max-h-[380px]"
                >
                  {content.trim() ? (
                    <MarkdownContent content={content} />
                  ) : (
                    <p className="font-mono text-xs text-black/50">
                      Pratinjau akan muncul di sini.
                    </p>
                  )}
                </section>
              ) : null}
            </div>
          </div>

          {/* Sample SQL + Uji Query SQL */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="material-sample-sql"
                className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
              >
                Contoh Query SQL *
              </label>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isTestingSql}
                onClick={handleTestSql}
                icon={
                  isTestingSql ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Play size={13} />
                  )
                }
              >
                {isTestingSql ? "Menguji..." : "Uji Query SQL"}
              </Button>
            </div>
            <textarea
              id="material-sample-sql"
              rows={3}
              spellCheck={false}
              value={sampleSql}
              onChange={(event) => setSampleSql(event.target.value)}
              className="w-full p-2.5 text-xs font-mono bg-[#181818] text-[#00D084] border-2 border-[#111111] focus:outline-none"
            />

            {sqlTestResult?.status === "success" && sqlTestResult.data ? (
              <div className="border-2 border-[#00A854] bg-[#D4F4DD]/50 p-3 space-y-2">
                <p className="font-mono text-xs font-bold text-[#006633] flex items-center gap-1.5">
                  <CheckCircle2 size={14} />
                  <span>
                    OK · {sqlTestResult.data.totalRows} baris ·{" "}
                    {sqlTestResult.data.executionTimeMs.toFixed(1)} ms
                  </span>
                </p>
                {sqlTestResult.data.columns.length > 0 &&
                sqlTestResult.data.rows.length > 0 ? (
                  <div className="overflow-x-auto border border-[#111111] bg-white">
                    <table className="w-full text-left font-mono text-[11px] border-collapse">
                      <thead className="bg-[#FFF3A3] border-b border-[#111111]">
                        <tr>
                          {sqlTestResult.data.columns.map((col) => (
                            <th
                              key={col}
                              className="p-1.5 border-r border-[#111111]/40 font-black last:border-r-0"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#111111]/20">
                        {sqlTestResult.data.rows.slice(0, 5).map((row) => {
                          const rowKey = JSON.stringify(row);
                          return (
                            <tr key={rowKey}>
                              {sqlTestResult.data?.columns.map((col) => (
                                <td
                                  key={`${rowKey}-${col}`}
                                  className="p-1.5 border-r border-[#111111]/20 last:border-r-0"
                                >
                                  {row[col] === null
                                    ? "NULL"
                                    : String(row[col])}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ) : null}

            {sqlTestResult?.status === "error" ? (
              <div className="border-2 border-[#ef4444] bg-red-50 p-3 space-y-1">
                <p className="font-mono text-xs font-bold text-[#991B1B] flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  <span>{sqlTestResult.message}</span>
                </p>
                {sqlTestResult.hint ? (
                  <p className="font-mono text-[11px] text-[#991B1B]/90">
                    Saran: {sqlTestResult.hint}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Multi-Attachment Section */}
          <div className="space-y-2 border-2 border-[#111111] bg-[#F7F7F2] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="material-attachments"
                className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] flex items-center gap-1.5"
              >
                <Paperclip size={14} />
                <span>
                  Lampiran File (Opsional · Maks {MAX_ATTACHMENTS_PER_MATERIAL}{" "}
                  file, 10 MB/file)
                </span>
              </label>
              <span className="font-mono text-[11px] font-bold text-black/60">
                Sisa slot: {remainingAttachmentSlots}
              </span>
            </div>

            <input
              ref={attachmentInputRef}
              id="material-attachments"
              type="file"
              accept=".pdf,.docx,.pptx"
              multiple
              disabled={remainingAttachmentSlots === 0 || isSubmitting}
              onChange={handleStageAttachments}
              className="w-full p-2 text-xs font-mono border-2 border-[#111111] bg-white file:mr-3 file:py-1 file:px-2.5 file:border file:border-[#111111] file:text-xs file:font-mono file:bg-[#FFD600] file:font-bold cursor-pointer disabled:opacity-50"
            />
            <p className="text-[11px] font-mono text-black/60">
              Format didukung: PDF (bisa preview langsung di halaman materi),
              DOCX, dan PPTX.
            </p>

            {existingAttachments.length > 0 ? (
              <div className="space-y-1.5 pt-2">
                <p className="font-mono text-[10px] font-bold uppercase text-black/60">
                  Lampiran Tersimpan
                </p>
                {existingAttachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-2 border border-[#111111] bg-white px-3 py-2 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText size={14} className="shrink-0" />
                      <span className="truncate font-bold">{att.fileName}</span>
                      <span className="text-[10px] text-black/60 shrink-0">
                        {getAttachmentExtensionLabel(att.fileName)} ·{" "}
                        {formatFileSize(att.fileSize)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={deletingAttachmentId === att.id}
                      onClick={() => handleDeleteExistingAttachment(att.id)}
                      className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                      aria-label={`Hapus lampiran ${att.fileName}`}
                    >
                      {deletingAttachmentId === att.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            {pendingFiles.length > 0 ? (
              <div className="space-y-1.5 pt-2">
                <p className="font-mono text-[10px] font-bold uppercase text-black/60">
                  Siap Diunggah Saat Disimpan
                </p>
                {pendingFiles.map((file, fileIdx) => (
                  <div
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex items-center justify-between gap-2 border border-dashed border-[#111111] bg-[#FFFDE7] px-3 py-2 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Upload size={14} className="shrink-0" />
                      <span className="truncate font-bold">{file.name}</span>
                      <span className="text-[10px] text-black/60 shrink-0">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingFiles((prev) =>
                          prev.filter((_, idx) => idx !== fileIdx),
                        )
                      }
                      className="text-red-600 font-bold p-1 cursor-pointer"
                      aria-label={`Batalkan ${file.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
                onClick={() => resetForm(true)}
                disabled={isSubmitting}
              >
                Batal Edit
              </Button>
            ) : null}
          </div>
        </form>
      ) : (
        <h2 id="materials-heading" className="sr-only">
          Daftar Materi Pembelajaran
        </h2>
      )}

      {/* Search & Filter Bar */}
      <div className="border-2 border-[#111111] bg-white p-4 shadow-[3px_3px_0_#111111] space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-black/50 pointer-events-none"
            />
            <Input
              aria-label="Cari materi"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari judul atau topik..."
              className="pl-8"
            />
          </div>

          <select
            aria-label="Filter status materi"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as "all" | Material["status"])
            }
            className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 font-mono text-xs text-[#111111] focus:bg-white focus:outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <select
            aria-label="Filter tingkat kesulitan"
            value={difficultyFilter}
            onChange={(event) =>
              setDifficultyFilter(
                event.target.value as "all" | Material["difficulty"],
              )
            }
            className="w-full bg-[#F7F7F2] border-2 border-[#111111] p-2.5 font-mono text-xs text-[#111111] focus:bg-white focus:outline-none"
          >
            <option value="all">Semua Tingkat</option>
            <option value="Dasar">Dasar</option>
            <option value="Menengah">Menengah</option>
            <option value="Lanjut">Lanjut</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-black/70">
          <span>
            Menampilkan {filteredMaterials.length} dari {materials.length}{" "}
            materi
          </span>
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setDifficultyFilter("all");
              }}
              className="font-bold underline text-[#111111] cursor-pointer"
            >
              Reset Filter
            </button>
          ) : null}
        </div>
      </div>

      {/* Material Cards List */}
      <div className="space-y-4">
        {materials.length === 0 ? (
          <p className="font-mono text-xs text-black/60 p-4 border-2 border-dashed border-black/30 text-center">
            Belum ada materi.
          </p>
        ) : filteredMaterials.length === 0 ? (
          <p className="font-mono text-xs text-black/60 p-4 border-2 border-dashed border-black/30 text-center">
            Tidak ada materi yang cocok dengan filter pencarian.
          </p>
        ) : (
          filteredMaterials.map((material) => {
            const isBusy = busyId === material.id;
            const datasetKey = encodeLinkedDataset(
              material.datasetType,
              material.datasetId,
            );
            const datasetLabel = datasetKey
              ? datasetLabelByKey.get(datasetKey) ??
                `${material.datasetType === "shared" ? "Dataset" : "Studi Kasus"}: ${material.datasetId}`
              : null;
            const attachmentCount = material.attachments?.length ?? 0;

            return (
              <article
                key={material.id}
                className="border-2 border-[#111111] bg-white p-5 shadow-[3px_3px_0_#111111] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black text-base text-[#111111]">
                    {material.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {attachmentCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 border border-[#111111] bg-[#F7F7F2] text-[#111111]">
                        <Paperclip size={10} />
                        {attachmentCount} Lampiran
                      </span>
                    ) : null}
                    {datasetLabel ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 border border-[#111111] bg-[#E8F0FE] text-[#0B57D0]">
                        <Database size={10} />
                        {datasetLabel}
                      </span>
                    ) : null}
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
                </div>
                <p className="text-xs font-mono text-black/70">
                  {material.topic} · {material.difficulty}
                </p>
                <p className="text-xs text-black/80 line-clamp-2">
                  {stripMarkdownPreview(material.content)}
                </p>
                <pre className="overflow-x-auto border-2 border-[#111111] bg-[#F7F7F2] p-3 text-xs font-mono text-[#111111] shadow-[2px_2px_0_#111111]">
                  {material.sampleSql}
                </pre>
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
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
                    onClick={() => duplicateMaterial(material)}
                    icon={<Copy size={13} />}
                  >
                    Duplikat
                  </Button>
                  <Link
                    href={`/dashboard/learning/${material.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-white px-3 py-1.5 font-mono text-xs font-bold shadow-[2px_2px_0_#111111] hover:bg-[#FFF3A3]"
                  >
                    <ExternalLink size={13} />
                    <span>Lihat sebagai Mahasiswa</span>
                  </Link>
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

                  {confirmDeleteId === material.id ? (
                    <div className="flex items-center gap-2 border-2 border-[#ef4444] bg-red-50 px-2 py-1">
                      <span className="font-mono text-[11px] font-bold text-[#991B1B]">
                        Yakin hapus?
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(material.id)}
                        className="border border-[#111111] bg-[#ef4444] px-2 py-0.5 font-mono text-[11px] font-bold text-white cursor-pointer"
                      >
                        {isBusy ? "Menghapus..." : "Ya, Hapus"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#111111] cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(material.id)}
                    >
                      Hapus Materi
                    </Button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
