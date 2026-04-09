import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Shield, ShieldAlert, UserPlus, Trash2, Loader2, Search, Mail } from "lucide-react";

interface AdminUser {
  id: string;
  user_id: string;
  role: string;
  created_at: string;
  email?: string;
  full_name?: string;
}

export const AdminUserManagement = () => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState<AdminUser | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchAdmins = async () => {
    setIsLoading(true);
    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("*")
      .in("role", ["admin", "super_admin"])
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching admin roles:", error);
      setIsLoading(false);
      return;
    }

    // Fetch profile info for each admin
    const enriched: AdminUser[] = [];
    for (const role of roles || []) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", role.user_id)
        .single();

      enriched.push({
        ...role,
        full_name: profile?.full_name || "Unknown",
        email: undefined, // Email isn't stored in profiles
      });
    }

    setAdmins(enriched);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleAddAdmin = async () => {
    if (!newAdminEmail.trim()) return;
    setIsSubmitting(true);

    try {
      // Look up user by email via edge function (we can't query auth.users directly)
      // Instead, search profiles or providers by matching
      // For now, we'll search the profiles table and match
      const { data: matchingProfiles, error: profileError } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .ilike("full_name", `%${newAdminEmail.trim()}%`);

      // Also check providers
      const { data: matchingProviders, error: providerError } = await supabase
        .from("providers")
        .select("user_id, full_name")
        .ilike("full_name", `%${newAdminEmail.trim()}%`);

      // Also try patients
      const { data: matchingPatients } = await supabase
        .from("patients")
        .select("user_id, full_name")
        .ilike("full_name", `%${newAdminEmail.trim()}%`);

      const allMatches = [
        ...(matchingProfiles || []),
        ...(matchingProviders || []),
        ...(matchingPatients || []),
      ];

      // Deduplicate by user_id
      const uniqueMap = new Map<string, { user_id: string; full_name: string }>();
      allMatches.forEach((m) => uniqueMap.set(m.user_id, m));
      const unique = Array.from(uniqueMap.values());

      if (unique.length === 0) {
        toast({
          title: "User Not Found",
          description: "No user found with that name. They must have an account first.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      if (unique.length > 1) {
        toast({
          title: "Multiple Users Found",
          description: `Found ${unique.length} users matching "${newAdminEmail}". Please use a more specific name.`,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const targetUser = unique[0];

      // Check if already admin
      const existing = admins.find((a) => a.user_id === targetUser.user_id);
      if (existing) {
        toast({
          title: "Already Admin",
          description: `${targetUser.full_name} already has the ${existing.role} role.`,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const { error: insertError } = await supabase
        .from("user_roles")
        .insert({ user_id: targetUser.user_id, role: "admin" as any });

      if (insertError) throw insertError;

      toast({
        title: "Admin Added",
        description: `${targetUser.full_name} has been granted admin access.`,
      });

      setNewAdminEmail("");
      setShowAddDialog(false);
      fetchAdmins();
    } catch (error: any) {
      console.error("Error adding admin:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add admin",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveAdmin = async () => {
    if (!showRemoveDialog) return;
    setIsSubmitting(true);

    try {
      if (showRemoveDialog.role === "super_admin") {
        toast({
          title: "Cannot Remove",
          description: "Super admin roles cannot be removed from this interface.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("id", showRemoveDialog.id);

      if (error) throw error;

      toast({
        title: "Admin Removed",
        description: `${showRemoveDialog.full_name}'s admin access has been revoked.`,
      });

      setShowRemoveDialog(null);
      fetchAdmins();
    } catch (error: any) {
      console.error("Error removing admin:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to remove admin",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredAdmins = admins.filter(
    (a) =>
      !searchQuery ||
      a.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search admins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)} className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add Admin
        </Button>
      </div>

      {filteredAdmins.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No admin users found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filteredAdmins.map((admin) => (
            <Card key={admin.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    {admin.role === "super_admin" ? (
                      <ShieldAlert className="h-5 w-5 text-primary" />
                    ) : (
                      <Shield className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{admin.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                      Added {new Date(admin.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge
                    variant={admin.role === "super_admin" ? "default" : "secondary"}
                    className="ml-2 capitalize"
                  >
                    {admin.role.replace("_", " ")}
                  </Badge>
                </div>

                {admin.role !== "super_admin" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setShowRemoveDialog(admin)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Admin Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Admin</DialogTitle>
            <DialogDescription>
              Search for an existing user by name to grant them admin access. They will be able to
              review and approve provider applications.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium mb-2 block">User Full Name</label>
            <Input
              placeholder="Enter user's full name..."
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-2">
              The user must already have an account on the platform.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleAddAdmin} disabled={isSubmitting || !newAdminEmail.trim()}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Grant Admin Access
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Admin Dialog */}
      <Dialog open={!!showRemoveDialog} onOpenChange={() => setShowRemoveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Admin Access</DialogTitle>
            <DialogDescription>
              Are you sure you want to revoke admin access for{" "}
              <strong>{showRemoveDialog?.full_name}</strong>? They will no longer be able to review
              provider applications.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemoveDialog(null)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleRemoveAdmin} disabled={isSubmitting}>
              {isSubmitting ? "Removing..." : "Remove Admin"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
