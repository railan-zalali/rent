"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button, Input } from "@/components/ui";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format alamat email tidak valid."),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .min(8, "Kata sandi minimal 8 karakter."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [authError, setAuthError] = React.useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);

    try {
      const result = await signIn("credentials", {
        email: values.email.trim().toLowerCase(),
        password: values.password,
        redirect: false,
      });

      if (!result || result.error) {
        setAuthError(
          "Email atau kata sandi tidak sesuai, atau akun Anda sedang dinonaktifkan. Silakan periksa kembali.",
        );
        return;
      }

      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      setAuthError(
        "Layanan autentikasi sedang tidak dapat dihubungi. Pastikan koneksi database aktif dan coba lagi.",
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {authError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">{authError}</p>
        </div>
      )}

      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <Input
            label="Email Akun"
            type="email"
            autoComplete="email"
            placeholder="admin@cahayaoutdoor.id"
            required
            disabled={isSubmitting}
            leftAdornment={<Mail className="size-4" />}
            error={errors.email?.message}
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <Input
            label="Kata Sandi"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Minimal 8 karakter"
            required
            disabled={isSubmitting}
            leftAdornment={<Lock className="size-4" />}
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showPassword}
                className="inline-flex size-7 items-center justify-center rounded-md text-charcoal-muted transition-colors hover:bg-sand-light hover:text-forest-green"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            }
            error={errors.password?.message}
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isSubmitting}
        loadingText="Memverifikasi akses..."
      >
        Masuk ke Dashboard
      </Button>

      <div className="border-t border-stone-border pt-4 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-green transition-colors hover:text-forest-hover hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Kembali ke Storefront Publik</span>
        </Link>
      </div>
    </form>
  );
}
