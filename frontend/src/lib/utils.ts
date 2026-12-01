import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPercent(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "0.0%";
  return `${(val * 100).toFixed(digits)}%`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getRiskBadgeClass(risk: string | undefined): string {
  switch (risk) {
    case "Critical":
      return "bg-[#7C2D3B]/15 text-[#7C2D3B] dark:bg-[#FB7185]/20 dark:text-[#FDA4AF] border border-[#7C2D3B]/30";
    case "High":
      return "bg-[#E05A47]/15 text-[#B93827] dark:bg-[#E05A47]/25 dark:text-[#FCA5A5] border border-[#E05A47]/35";
    case "Medium":
      return "bg-[#D97706]/15 text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D] border border-[#D97706]/30";
    case "Low":
      return "bg-[#0F6B5E]/15 text-[#0F6B5E] dark:bg-[#2DD4BF]/20 dark:text-[#5EEAD4] border border-[#0F6B5E]/30";
    default:
      return "bg-muted text-muted-foreground border border-border";
  }
}

export function getStatusBadgeClass(status: string | undefined): string {
  switch (status) {
    case "Confirmed Fraud":
    case "Rejected":
      return "bg-[#7C2D3B]/15 text-[#7C2D3B] dark:bg-[#FB7185]/20 dark:text-[#FDA4AF]";
    case "Flagged":
      return "bg-[#E05A47]/15 text-[#B93827] dark:bg-[#E05A47]/25 dark:text-[#FCA5A5]";
    case "Under Review":
    case "In Progress":
    case "Open":
      return "bg-[#D97706]/15 text-[#B45309] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]";
    case "Cleared":
    case "Cleared / Legitimate":
    case "Closed":
      return "bg-[#0F6B5E]/15 text-[#0F6B5E] dark:bg-[#2DD4BF]/20 dark:text-[#5EEAD4]";
    default:
      return "bg-secondary text-secondary-foreground";
  }
}
