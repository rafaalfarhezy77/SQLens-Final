"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { changePasswordAction, updateProfileAction } from "@/lib/auth/actions";

export function ProfileCard({
  user,
}: {
  user: { name: string; email: string; role: "mahasiswa" | "dosen" };
}) {
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [state, formAction, isPending] = useActionState(updateProfileAction, {
    success: false,
    message: "",
  });

  const [passwordState, passwordFormAction, isPasswordPending] = useActionState(
    changePasswordAction,
    {
      success: false,
      message: "",
      timestamp: 0,
    },
  );

  useEffect(() => {
    if (passwordState.success && passwordState.timestamp > 0) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [passwordState.success, passwordState.timestamp]);

  return (
    <div className="space-y-6 max-w-2xl">
      <section
        aria-labelledby="profile-heading"
        className="border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_0px_#111111] space-y-5"
      >
        <div className="border-b-2 border-[#111111] pb-3">
          <h2
            id="profile-heading"
            className="font-black text-xl uppercase tracking-tight text-[#111111]"
          >
            Profil Akun
          </h2>
          <p className="text-xs font-mono text-black/60 mt-0.5">
            Identitas sesi tepercaya yang terverifikasi di server.
          </p>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono p-4 bg-[#F7F7F2] border-2 border-[#111111]">
          <div>
            <dt className="font-bold text-black/60 uppercase text-[10px]">
              Email Terdaftar
            </dt>
            <dd className="font-bold text-sm text-[#111111] mt-0.5">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-black/60 uppercase text-[10px]">
              Peran Pengguna
            </dt>
            <dd className="font-bold text-sm uppercase mt-0.5 text-[#111111]">
              <span className="bg-[#FFD600] px-2 py-0.5 border border-[#111111]">
                {user.role === "dosen" ? "Dosen/Asisten" : "Mahasiswa"}
              </span>
            </dd>
          </div>
        </dl>
        <form action={formAction} className="space-y-3 pt-2">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-name"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
            >
              Nama Tampilan
            </label>
            <Input
              id="profile-name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
            />
          </div>
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
          {state.message ? (
            <p
              role="status"
              className={`p-3 border-2 border-[#111111] text-xs font-mono font-medium shadow-[2px_2px_0px_0px_#111111] ${
                state.success
                  ? "bg-[#E8F8F0] text-[#006633]"
                  : "bg-[#FFF3A3] text-[#111111]"
              }`}
            >
              {state.message}
            </p>
          ) : null}
        </form>
      </section>

      <section
        aria-labelledby="security-heading"
        className="border-2 border-[#111111] bg-white p-6 shadow-[4px_4px_0px_0px_#111111] space-y-5"
      >
        <div className="border-b-2 border-[#111111] pb-3">
          <h2
            id="security-heading"
            className="font-black text-xl uppercase tracking-tight text-[#111111]"
          >
            Keamanan &amp; Kata Sandi
          </h2>
          <p className="text-xs font-mono text-black/60 mt-0.5">
            Perbarui kata sandi akun kamu secara berkala untuk menjaga keamanan
            sesi belajar.
          </p>
        </div>

        <form action={passwordFormAction} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="current-password"
              className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
            >
              Kata Sandi Saat Ini
            </label>
            <Input
              id="current-password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              minLength={6}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
              >
                Kata Sandi Baru
              </label>
              <Input
                id="new-password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={8}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="text-xs font-mono font-bold uppercase tracking-wider text-[#111111] block"
              >
                Konfirmasi Kata Sandi Baru
              </label>
              <Input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={8}
              />
            </div>
          </div>

          <Button type="submit" size="sm" disabled={isPasswordPending}>
            {isPasswordPending ? "Memperbarui..." : "Perbarui Kata Sandi"}
          </Button>

          {passwordState.message ? (
            <p
              role="status"
              className={`p-3 border-2 border-[#111111] text-xs font-mono font-medium shadow-[2px_2px_0px_0px_#111111] ${
                passwordState.success
                  ? "bg-[#E8F8F0] text-[#006633]"
                  : "bg-[#FFE6E6] text-[#991B1B]"
              }`}
            >
              {passwordState.message}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
