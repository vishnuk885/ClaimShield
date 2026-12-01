import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorBanner,
  Input,
  Label,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { apiClient, extractErrorMessage } from "@/services/api";
import type { User, UserRole } from "@/types";

export function UserManagementPage() {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("FRAUD_ANALYST");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => (await apiClient.get<{ items: User[] }>("/api/admin/users")).data,
  });

  const createMutation = useMutation({
    mutationFn: async () => (await apiClient.post("/api/admin/users", { full_name: fullName, email, password, role })).data,
    onSuccess: () => {
      toast.success("User created.");
      setFullName("");
      setEmail("");
      setPassword("");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: { role?: UserRole; is_active?: boolean } }) =>
      (await apiClient.patch(`/api/admin/users/${id}`, updates)).data,
    onSuccess: () => {
      toast.success("User updated.");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) return <Skeleton className="h-80 w-full" />;
  if (isError) return <ErrorBanner message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">User &amp; Role Management</h1>
        <p className="text-sm text-muted-foreground">Provision investigators, auditors, and officers securely with Argon2 hashing.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Staff Account</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div className="space-y-1">
            <Label>Full Name</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Alex Rivera" />
          </div>
          <div className="space-y-1">
            <Label>Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@claimshield.org" />
          </div>
          <div className="space-y-1">
            <Label>Password</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="StrongPass123" />
          </div>
          <div className="space-y-1">
            <Label>Role</Label>
            <Select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
              <option value="CLAIMS_OFFICER">CLAIMS_OFFICER</option>
              <option value="FRAUD_ANALYST">FRAUD_ANALYST</option>
              <option value="AUDITOR">AUDITOR</option>
              <option value="ADMIN">ADMIN</option>
            </Select>
          </div>
          <Button onClick={() => createMutation.mutate()} loading={createMutation.isPending}>
            <UserPlus className="h-4 w-4" /> Create User
          </Button>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-bold">Name</th>
                <th className="px-4 py-3 font-bold">Email</th>
                <th className="px-4 py-3 font-bold">Role</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Created</th>
                <th className="px-4 py-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data?.items.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold">{u.full_name}</td>
                  <td className="px-4 py-3 text-xs font-mono">{u.email}</td>
                  <td className="px-4 py-3">
                    <Select
                      value={u.role}
                      onChange={(e) => updateMutation.mutate({ id: u.id, updates: { role: e.target.value as UserRole } })}
                      className="h-8 text-xs w-40"
                    >
                      <option value="CLAIMS_OFFICER">CLAIMS_OFFICER</option>
                      <option value="FRAUD_ANALYST">FRAUD_ANALYST</option>
                      <option value="AUDITOR">AUDITOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={u.is_active ? "bg-[#0F6B5E]/15 text-[#0F6B5E]" : "bg-[#E05A47]/15 text-[#E05A47]"}>
                      {u.is_active ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateMutation.mutate({ id: u.id, updates: { is_active: !u.is_active } })}
                    >
                      {u.is_active ? "Deactivate" : "Activate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
