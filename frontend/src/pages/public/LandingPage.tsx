import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Cpu, FileSearch, Lock, Moon, ShieldCheck, Sun } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Button, Card, CardContent } from "@/components/ui/primitives";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const reducedMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background hover:bg-muted"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#F59E0B]" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button>Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/signin">
                  <Button variant="ghost">Sign In</Button>
                </Link>
                <Link to="/signup">
                  <Button>Create Account</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#0F6B5E]/30 bg-[#0F6B5E]/10 px-3.5 py-1.5 text-xs font-bold text-[#0F6B5E] dark:text-[#5EEAD4]">
              <ShieldCheck className="h-4 w-4" />
              Healthcare Insurance Fraud Triage • ML + Human Oversight
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Detect high-risk healthcare claims before{" "}
              <span className="text-[#0F6B5E] dark:text-[#2DD4BF]">improper payouts</span> leave the ledger.
            </h1>

            <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
              ClaimShield pairs a trained scikit-learn &amp; XGBoost ensemble pipeline with Special Investigations Unit
              (SIU) case workflows, explainable risk attribution, and full audit logging in MongoDB Atlas.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link to={isAuthenticated ? "/predict" : "/signup"}>
                <Button size="lg">
                  {isAuthenticated ? "Launch Fraud Scoring" : "Get Started"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/signin">
                <Button variant="outline" size="lg">
                  Sign In to Workspace
                </Button>
              </Link>
            </div>

            <div className="rounded-2xl border border-[#D97706]/30 bg-[#D97706]/10 p-4 text-xs text-foreground">
              <strong className="font-bold">Transparency &amp; Clinical Governance Notice:</strong> ClaimShield&apos;s
              models are trained on <code className="font-mono">synthetic_health_claims.csv</code> (synthetic data).
              Predictions are probabilistic risk signals designed to prioritize human review — never automated claim rejections.
            </div>
          </motion.div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-border bg-gradient-to-br from-[#0F4C43] via-[#135D52] to-[#0A312B] p-7 text-[#FAF7F2] shadow-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6EE7B7]">Live Architecture Highlights</p>
              <div className="mt-5 space-y-4">
                {[
                  {
                    icon: Cpu,
                    title: "Single-Artifact ML Pipeline",
                    desc: "Identical ClaimFeatureEngineer + ColumnTransformer + Ensemble executed in FastAPI via joblib.",
                  },
                  {
                    icon: FileSearch,
                    title: "SIU Investigation Lifecycle",
                    desc: "Assign analysts, record review notes, and enforce role-gated final fraud determinations.",
                  },
                  {
                    icon: Lock,
                    title: "Argon2 + JWT RBAC",
                    desc: "Zero frontend DB exposure, hashed credentials, and full audit trails in MongoDB Atlas.",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex gap-3.5 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                      <Icon className="h-5 w-5 shrink-0 text-[#FCA5A5] mt-0.5" />
                      <div>
                        <h3 className="text-sm font-bold">{item.title}</h3>
                        <p className="mt-0.5 text-xs text-white/80">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>

        <section className="mt-16 grid gap-5 md:grid-cols-3">
          {[
            {
              title: "Real-Time Claim Scoring",
              body: "Submit 25 validated clinical, provider, and billing fields to receive fraud probability, risk tier, and local feature sensitivity.",
            },
            {
              title: "Authentic Model Evaluation",
              body: "Inspect saved ROC-AUC, PR-AUC, Confusion Matrix, Cross-Validation, and Error Analysis directly from JSON artifacts.",
            },
            {
              title: "MongoDB Atlas Persistence",
              body: "Track claims, prediction history, investigation notes, operational reports, and compliance audit logs in real time.",
            },
          ].map((card) => (
            <Card key={card.title}>
              <CardContent className="p-6">
                <CheckCircle2 className="h-5 w-5 text-[#0F6B5E] dark:text-[#2DD4BF]" />
                <h3 className="mt-3 text-base font-bold">{card.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{card.body}</p>
              </CardContent>
            </Card>
          ))}
        </section>
      </main>
    </div>
  );
}
