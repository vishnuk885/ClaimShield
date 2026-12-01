import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { signupSchema } from "@/schemas/validation";
import { extractErrorMessage } from "@/services/api";

type SignupFormValues = z.infer<typeof signupSchema>;

export function SignUpPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
      accept_terms: false,
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    try {
      const user = await signup(values);
      toast.success(`Account created for ${user.full_name}`);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, "Unable to create account.");
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-background">
      {/* Left Creative Panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#162C28] via-[#0F4C43] to-[#234E46] p-12 text-[#FAF7F2]">
        <motion.div
          animate={reducedMotion ? undefined : { scale: [1, 1.07, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -left-16 bottom-12 h-72 w-72 rounded-full bg-[#E05A47]/15 border border-white/10"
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
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#FCD34D]">
            New Claims Officer Onboarding
          </span>
          <h2 className="text-4xl font-extrabold leading-tight">
            Start scoring claims with verified ML intelligence.
          </h2>
          <p className="text-sm leading-relaxed text-white/80">
            New accounts are provisioned with Claims Officer permissions. Administrators can elevate analyst or auditor roles inside the Admin panel.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/65">
          ClaimShield • MongoDB Atlas &amp; Scikit-Learn/XGBoost Pipeline
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md space-y-5 rounded-3xl border border-border bg-card p-8 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <Link to="/">
              <BrandLogo />
            </Link>
            <Link to="/signin" className="text-xs font-bold text-primary hover:underline">
              Sign In
            </Link>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Create your account</h1>
            <p className="mt-1 text-sm text-muted-foreground">Join the ClaimShield healthcare fraud operations workspace.</p>
          </div>

          {serverError && (
            <div className="rounded-xl border border-[#E05A47]/40 bg-[#E05A47]/10 px-3.5 py-2.5 text-xs font-medium text-[#9A2E20] dark:text-[#FCA5A5]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="full_name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="full_name" placeholder="Dr. Maya Lin" className="pl-9" {...register("full_name")} />
              </div>
              {errors.full_name && <p className="text-xs text-[#E05A47]">{errors.full_name.message}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="signup_email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="signup_email" type="email" placeholder="maya.lin@payer.org" className="pl-9" {...register("email")} />
              </div>
              {errors.email && <p className="text-xs text-[#E05A47]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="signup_password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="signup_password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 chars, upper, lower & number"
                  className="pl-9 pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-[#E05A47]">{errors.password.message}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="confirm_password">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="confirm_password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  className="pl-9"
                  {...register("confirm_password")}
                />
              </div>
              {errors.confirm_password && <p className="text-xs text-[#E05A47]">{errors.confirm_password.message}</p>}
            </div>

            <div className="space-y-1 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-input accent-primary" {...register("accept_terms")} />
                <span>
                  I accept the ClaimShield operational terms and understand ML fraud scores require human confirmation.
                </span>
              </label>
              {errors.accept_terms && <p className="text-xs text-[#E05A47]">{errors.accept_terms.message}</p>}
            </div>

            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Create Account
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link to="/signin" className="font-bold text-primary hover:underline">
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
