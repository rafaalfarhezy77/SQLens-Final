"use server";

import { redirect } from "next/navigation";
import {
  loginSchema,
  registerSchema,
  type AuthActionState,
} from "@/lib/schemas/auth";
import {
  createSession,
  destroySession,
  getSession,
  isSessionSigningConfigured,
} from "./session";
import {
  authenticateWithBackend,
  updateUserProfileOnBackend,
} from "@/lib/api/server/auth";

/**
 * Server Action untuk memproses login mahasiswa/pengguna.
 */
export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = formData.get("email")?.toString() || "";
  const password = formData.get("password")?.toString() || "";

  // 1. Validasi input menggunakan Zod
  const validation = loginSchema.safeParse({ email, password });

  if (!validation.success) {
    return {
      success: false,
      message: "Data yang dimasukkan tidak valid.",
      fieldErrors: validation.error.flatten().fieldErrors,
      timestamp: Date.now(),
    };
  }

  if (!isSessionSigningConfigured()) {
    return {
      success: false,
      message: "Konfigurasi sesi server belum tersedia.",
      timestamp: Date.now(),
    };
  }

  const result = await authenticateWithBackend(
    "/v1/auth/login",
    validation.data,
  );
  if (!result.user) {
    return {
      success: false,
      message:
        result.error ?? "Email atau kata sandi tidak cocok. Silakan coba lagi.",
      isWaking: result.isWaking,
      timestamp: Date.now(),
    };
  }

  // Backend verifies persisted credentials; Next owns the browser-safe session cookie.
  await createSession({
    ...result.user,
  });

  // 4. Redirect ke rute private dashboard sesuai peran
  const loginDestination =
    result.user.role === "dosen" ? "/dashboard/lecturer" : "/dashboard";
  redirect(loginDestination);
}

/**
 * Server Action untuk pendaftaran akun mahasiswa baru atau dosen.
 */
export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const name = formData.get("name")?.toString() || "";
  const email = formData.get("email")?.toString() || "";
  const role = formData.get("role")?.toString() || "mahasiswa";
  const inviteCode = formData.get("inviteCode")?.toString() || "";
  const password = formData.get("password")?.toString() || "";
  const confirmPassword = formData.get("confirmPassword")?.toString() || "";

  // 1. Validasi input menggunakan Zod
  const validation = registerSchema.safeParse({
    name,
    email,
    role,
    inviteCode,
    password,
    confirmPassword,
  });

  if (!validation.success) {
    return {
      success: false,
      message: "Periksa kembali isian formulir pendaftaran Anda.",
      fieldErrors: validation.error.flatten().fieldErrors,
      timestamp: Date.now(),
    };
  }

  if (!isSessionSigningConfigured()) {
    return {
      success: false,
      message: "Konfigurasi sesi server belum tersedia.",
      timestamp: Date.now(),
    };
  }

  const validData = validation.data;
  const result = await authenticateWithBackend("/v1/auth/register", {
    name: validData.name,
    email: validData.email,
    password: validData.password,
    role: validData.role,
    ...(validData.role === "dosen"
      ? { inviteCode: validData.inviteCode }
      : {}),
  });
  if (!result.user) {
    return {
      success: false,
      message: result.error ?? "Akun tidak dapat dibuat.",
      fieldErrors: result.fieldErrors,
      isWaking: result.isWaking,
      timestamp: Date.now(),
    };
  }

  // Backend persists the account; Next owns the browser-safe session cookie.
  await createSession({
    ...result.user,
  });

  // 3. Redirect ke dashboard sesuai peran akun yang didaftarkan
  const registerDestination =
    result.user.role === "dosen" ? "/dashboard/lecturer" : "/dashboard";
  redirect(registerDestination);
}

/**
 * Server Action untuk keluar dari sesi (logout).
 */
export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export async function updateProfileAction(
  _prevState: { success?: boolean; message?: string },
  formData: FormData,
): Promise<{ success: boolean; message: string }> {
  const name = formData.get("name")?.toString().trim() || "";
  if (name.length < 2) {
    return { success: false, message: "Nama minimal 2 karakter." };
  }
  if (name.length > 120) {
    return { success: false, message: "Nama maksimal 120 karakter." };
  }

  const currentSession = await getSession();
  if (!currentSession) {
    return {
      success: false,
      message: "Sesi tidak ditemukan. Silakan login kembali.",
    };
  }

  const result = await updateUserProfileOnBackend(name);
  if (!result.user || result.error) {
    return {
      success: false,
      message: result.error || "Gagal memperbarui profil.",
    };
  }

  await createSession({
    ...result.user,
  });

  return { success: true, message: "Profil berhasil diperbarui!" };
}
