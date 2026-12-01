import React from "react";
import { ShieldCheck, User as UserIcon } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";
import { useAuth } from "@/context/AuthContext";
import { formatDateTime } from "@/lib/utils";

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">User Profile</h1>
        <p className="text-sm text-muted-foreground">Your ClaimShield identity and role-based access permissions.</p>
      </div>
      <Card>
        <CardHeader className="flex-row items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-primary-foreground">
            {user.full_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <CardTitle className="text-lg">{user.full_name}</CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-xl border border-border p-3.5">
            <span className="text-xs font-bold uppercase text-muted-foreground block">Assigned Role</span>
            <Badge className="mt-1 bg-primary/15 text-primary">{user.role}</Badge>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <span className="text-xs font-bold uppercase text-muted-foreground block">Account Status</span>
            <span className="mt-1 inline-flex items-center gap-1.5 font-semibold text-[#0F6B5E] dark:text-[#2DD4BF]">
              <ShieldCheck className="h-4 w-4" /> {user.is_active ? "Active" : "Deactivated"}
            </span>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <span className="text-xs font-bold uppercase text-muted-foreground block">Account Created</span>
            <span className="font-medium">{formatDateTime(user.created_at)}</span>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <span className="text-xs font-bold uppercase text-muted-foreground block">User ID</span>
            <span className="font-mono text-xs flex items-center gap-1"><UserIcon className="h-3.5 w-3.5" /> {user.id}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
