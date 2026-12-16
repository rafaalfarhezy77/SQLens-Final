import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/schemas/auth";

describe("registerSchema role & inviteCode validation", () => {
  it("allows mahasiswa registration without inviteCode", () => {
    const result = registerSchema.safeParse({
      name: "Andi Saputra",
      email: "andi@example.com",
      role: "mahasiswa",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(result.success).toBe(true);
  });

  it("rejects dosen registration when inviteCode is empty", () => {
    const result = registerSchema.safeParse({
      name: "Dr. Dosen",
      email: "dosen@example.com",
      role: "dosen",
      inviteCode: "",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.inviteCode?.[0]).toBeTruthy();
    }
  });

  it("allows dosen registration when inviteCode is provided", () => {
    const result = registerSchema.safeParse({
      name: "Dr. Dosen",
      email: "dosen@example.com",
      role: "dosen",
      inviteCode: "DOSEN-SECRET",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(result.success).toBe(true);
  });
});
