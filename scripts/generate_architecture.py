"""Generate ClaimShield system architecture diagram (architecture.png)."""

from __future__ import annotations

from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.patches as patches
import matplotlib.pyplot as plt


def draw_box(ax, x, y, w, h, title, lines, facecolor, edgecolor, title_color="#111827"):
    box = patches.FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.12,rounding_size=0.18",
        linewidth=1.8,
        edgecolor=edgecolor,
        facecolor=facecolor,
    )
    ax.add_patch(box)
    ax.text(x + w / 2, y + h - 0.28, title, ha="center", va="top", fontsize=10.5, fontweight="bold", color=title_color)
    body = "\n".join(lines)
    ax.text(x + w / 2, y + h / 2 - 0.14, body, ha="center", va="center", fontsize=8.3, color="#1F2937", linespacing=1.35)


def draw_arrow(ax, x1, y1, x2, y2, label="", color="#374151"):
    ax.annotate(
        "",
        xy=(x2, y2),
        xytext=(x1, y1),
        arrowprops=dict(arrowstyle="-|>,head_width=0.28,head_length=0.45", lw=1.7, color=color),
    )
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(mx, my + 0.14, label, ha="center", va="bottom", fontsize=7.8, fontweight="bold", color=color,
                bbox=dict(boxstyle="round,pad=0.15", facecolor="#FFFDF8", edgecolor="none", alpha=0.85))


def main() -> None:
    fig, ax = plt.subplots(figsize=(15, 8.8), dpi=180)
    fig.patch.set_facecolor("#FAF7F2")
    ax.set_facecolor("#FAF7F2")
    ax.set_xlim(0, 15)
    ax.set_ylim(0, 9.2)
    ax.axis("off")

    # Title banner
    ax.text(
        7.5, 8.85,
        "ClaimShield — End-to-End Healthcare Claim Fraud Detection Architecture",
        ha="center", va="center", fontsize=15, fontweight="bold", color="#0F3D3E"
    )
    ax.text(
        7.5, 8.45,
        "Data Ingestion  ->  ML Training & Joblib Persistence  ->  FastAPI Inference & RBAC  ->  MongoDB Atlas  ->  React TypeScript UI",
        ha="center", va="center", fontsize=9.5, color="#4B5563"
    )

    # Layer 1: ML & Data Pipeline (Bottom/Left)
    draw_box(
        ax, 0.4, 5.4, 3.3, 2.5,
        "1. Dataset & ML Workflow",
        [
            "dataset/synthetic_health_claims.csv",
            "(20,100 rows, 30 columns)",
            "Cleaning -> 19,928 unique claims",
            "ml_core.features: ClaimFeatureEngineer",
            "33-section Notebook & Stratified CV",
            "RF, GB, AdaBoost, XGBoost, Stacking",
        ],
        facecolor="#E6F4F1", edgecolor="#0F766E", title_color="#0F5132"
    )

    draw_box(
        ax, 0.4, 2.2, 3.3, 2.3,
        "2. Saved ML Artifacts",
        [
            "models/model_pipeline.joblib",
            "(Preprocessor + FeatureEng + Ensemble)",
            "models/model_metadata.json",
            "models/model_evaluation.json",
            "models/model_comparison.json",
            "dataset/reports/*.png (17 charts)",
        ],
        facecolor="#FEF3C7", edgecolor="#D97706", title_color="#92400E"
    )

    # Layer 2: FastAPI Backend (Center)
    draw_box(
        ax, 5.1, 4.6, 4.6, 3.3,
        "3. FastAPI Backend (backend/app.py)",
        [
            "Lifespan Startup: Loads model_pipeline.joblib ONCE",
            "Argon2 Password Hash + JWT HS256 + Rate Limiting",
            "RBAC: ADMIN | CLAIMS_OFFICER | FRAUD_ANALYST | AUDITOR",
            "POST /predict -> Live Inference + Sensitivity Explanation",
            "GET /health -> Live MongoDB Ping + Model Check",
            "/api/claims | /api/investigations | /api/analytics",
            "/api/models/* | /api/reports | /api/notifications | /api/admin",
        ],
        facecolor="#FFEDE8", edgecolor="#E05A47", title_color="#9A2E20"
    )

    # Layer 3: MongoDB Atlas (Bottom Center)
    draw_box(
        ax, 5.1, 1.3, 4.6, 2.4,
        "4. MongoDB Atlas (Database: claimshield)",
        [
            "PyMongo AsyncMongoClient + Unique Indexes",
            "Collections: users, claims, predictions,",
            "investigations, notifications, reports,",
            "audit_logs, model_versions, revoked_tokens",
            "Credentials isolated in backend/.env",
        ],
        facecolor="#EDE9FE", edgecolor="#6D28D9", title_color="#4C1D95"
    )

    # Layer 4: React Frontend (Right)
    draw_box(
        ax, 11.0, 2.2, 3.6, 5.7,
        "5. React + TypeScript Frontend",
        [
            "Vite + Tailwind + Recharts + Framer Motion",
            "TanStack Query + React Hook Form + Zod",
            "Axios JWT Interceptor & Protected Routes",
            "----------------------------------",
            "Public: Landing, Sign In, Sign Up",
            "Operations: Dashboard, Claims CRUD,",
            "  Fraud Prediction & History, Investigations",
            "Intelligence: Analytics, Provider Insights,",
            "  Model Performance, Comparison & XAI",
            "Governance: Reports, Notifications,",
            "  Profile, Admin Users & Audit Logs",
            "Light & Dark Themes (Emerald / Coral / Cream)",
        ],
        facecolor="#ECFDF5", edgecolor="#047857", title_color="#065F46"
    )

    # Footer Disclaimer
    ax.text(
        7.5, 0.5,
        "Human-in-the-Loop Policy: ML predictions are fraud risk signals for SIU triage — never automated claim rejections or proof of fraud.",
        ha="center", va="center", fontsize=8.8, style="italic", color="#6B7280",
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#F3EFE6", edgecolor="#D1D5DB")
    )

    # Arrows
    draw_arrow(ax, 2.05, 5.4, 2.05, 4.55, "joblib.dump()", "#0F766E")
    draw_arrow(ax, 3.7, 3.4, 5.1, 5.7, "Startup Load", "#D97706")
    draw_arrow(ax, 7.4, 4.6, 7.4, 3.75, "Async Read/Write", "#6D28D9")
    draw_arrow(ax, 9.7, 6.2, 11.0, 6.2, "JSON / REST", "#047857")
    draw_arrow(ax, 11.0, 5.3, 9.7, 5.3, "HTTPS + JWT", "#E05A47")

    out_path = Path(__file__).resolve().parent.parent / "architecture.png"
    plt.savefig(out_path, bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)
    print(f"Saved architecture diagram to {out_path}")


if __name__ == "__main__":
    main()
