import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/schemas/auth";

describe("registerSchema role validation", () => {
  it("allows mahasiswa registration", () => {
    const result = registerSchema.safeParse({
      name: "Andi Saputra",
      email: "andi@example.com",
      role: "mahasiswa",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(result.success).toBe(true);
  });

  it("allows dosen registration without any invite code", () => {
    const result = registerSchema.safeParse({
      name: "Dr. Dosen",
      email: "dosen@example.com",
      role: "dosen",
      password: "Password123",
      confirmPassword: "Password123",
    });

    expect(result.success).toBe(true);
  });

  it("rejects mismatched confirmPassword", () => {
    const result = registerSchema.safeParse({
      name: "Dr. Dosen",
      email: "dosen@example.com",
      role: "dosen",
      password: "Password123",
      confirmPassword: "DifferentPassword",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.flatten().fieldErrors.confirmPassword?.[0],
      ).toBeTruthy();
    }
  });
});
