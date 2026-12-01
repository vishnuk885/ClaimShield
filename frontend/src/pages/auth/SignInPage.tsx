import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { loginSchema } from "@/schemas/validation";
import { extractErrorMessage } from "@/services/api";

type LoginFormValues = z.infer<typeof loginSchema>;

export function SignInPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  const [showPassword, setShowPassword] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember_me: true },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password, values.remember_me);
      toast.success(`Welcome back, ${user.full_name}`);
      navigate(from, { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, "Unable to sign in.");
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-background">
      {/* Left Creative Emerald Panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B3B34] via-[#0F5248] to-[#17352F] p-12 text-[#FAF7F2]">
        <motion.div
          animate={reducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/15 bg-[#E05A47]/10"
        />
        <motion.div
          animate={reducedMotion ? undefined : { y: [0, -14, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -bottom-16 left-12 h-56 w-56 rounded-3xl rotate-12 bg-[#D97706]/15 border border-white/10"
        />

        <Link to="/" className="relative z-10 inline-flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <ShieldCheck className="h-6 w-6 text-[#6EE7B7]" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">
            Claim<span className="text-[#FCA5A5]">Shield</span>
          </span>
        </Link>

        <div className="relative z-10 max-w-lg space-y-5">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#6EE7B7]">
            Healthcare Fraud Intelligence Platform
          </span>
          <h2 className="text-4xl font-extrabold leading-tight">
            Clinical precision meets explainable fraud risk scoring.
          </h2>
          <p className="text-sm leading-relaxed text-white/80">
            Access live ML risk assessments, claim adjudications, SIU investigation case files, and saved model evaluation metrics.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/65">
          Protected with Argon2 password hashing &amp; signed JWT authentication.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md space-y-6 rounded-3xl border border-border bg-card p-8 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <Link to="/">
              <BrandLogo />
            </Link>
            <Link to="/signup" className="text-xs font-bold text-primary hover:underline">
              Create account
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Sign in to ClaimShield</h1>
            <p className="mt-1 text-sm text-muted-foreground">Enter your credentials to access your claims workspace.</p>
          </div>

          {serverError && (
            <div className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3.5 py-2.5 text-xs font-medium text-[#9A2E20] dark:text-[#FCA5A5]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="officer@hospital.org" className="pl-9" {...register("email")} />
              </div>
              {errors.email && <p className="text-xs text-[#E05A47]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className="pl-9 pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-[#E05A47]">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 font-medium text-foreground cursor-pointer">
                <input type="checkbox" className="h-4 w-4 rounded border-input accent-primary" {...register("remember_me")} />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setShowForgotNote((v) => !v)}
                className="font-semibold text-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {showForgotNote && (
              <div className="rounded-xl border border-[#D97706]/40 bg-[#D97706]/10 p-3 text-xs text-foreground">
                Automated email password reset is not configured in this local deployment. Please contact your ClaimShield Administrator to reset or reactivate your account.
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Sign In
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link to="/signup" className="font-bold text-primary hover:underline">
              Sign Up
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
