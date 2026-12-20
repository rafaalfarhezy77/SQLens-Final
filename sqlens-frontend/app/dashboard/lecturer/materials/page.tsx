import { PageHeader } from "@/components/layout/page-header";
import { MaterialManager } from "@/components/lecturer/material-manager";
import { SharedDatasetManager } from "@/components/lecturer/shared-dataset-manager";
import { requireDosen } from "@/lib/auth/guards";
import { listMaterialsForCurrentUser } from "@/lib/api/server/materials";
import { getSharedDatasets } from "@/lib/api/server/shared-datasets";
import { getStudyCases } from "@/lib/api/server/study-cases";
import type { Material } from "@/lib/api/contracts/lecturer";
import type { SharedDataset } from "@/lib/api/contracts/shared-datasets";
import type { StudyCaseSummary } from "@/lib/api/contracts/study-cases";

export default async function MaterialsPage() {
  await requireDosen();
  let materials: Material[] = [];
  let materialsError = false;
  let sharedDatasets: SharedDataset[] = [];
  let studyCases: StudyCaseSummary[] = [];

  try {
    materials = await listMaterialsForCurrentUser();
  } catch {
    materials = [];
    materialsError = true;
  }

  try {
    sharedDatasets = await getSharedDatasets();
  } catch {
    sharedDatasets = [];
  }

  try {
    studyCases = await getStudyCases();
  } catch {
    studyCases = [];
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Materi, Latihan & Dataset Kelas"
        badge="DOSEN/ASISTEN"
        description="Kelola modul pembelajaran Markdown, lampiran dokumen, dan unggah basis data studi kasus tugas kelas untuk mahasiswa."
      />
      {materialsError ? (
        <div
          role="alert"
          className="border-2 border-[#FF5A5F] bg-red-50 p-4 font-mono text-xs font-bold text-[#FF5A5F] shadow-[3px_3px_0_#FF5A5F]"
        >
          Daftar materi belum dapat dimuat dari backend SQLens. Pastikan
          layanan FastAPI dan PostgreSQL aktif.
        </div>
      ) : null}
      <SharedDatasetManager initialDatasets={sharedDatasets} />
      <MaterialManager
        initialMaterials={materials}
        sharedDatasets={sharedDatasets}
        studyCases={studyCases}
      />
    </div>
  );
}
