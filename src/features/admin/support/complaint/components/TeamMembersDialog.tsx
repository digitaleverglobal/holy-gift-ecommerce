"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Users, UserPlus, X } from "lucide-react";
import {
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
} from "../lib/api/complaintApi";
import type { ComplaintTeam } from "../types/complaint.types";
import { AdminSelector } from "./AdminSelector";

interface TeamMembersDialogProps {
  team: ComplaintTeam | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role?: string;
}

export function TeamMembersDialog({
  team,
  open,
  onOpenChange,
  onSuccess,
}: TeamMembersDialogProps) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newMemberId, setNewMemberId] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isRemoving, setIsRemoving] = useState<string | null>(null);

  useEffect(() => {
    if (open && team) {
      loadMembers();
    }
  }, [open, team]);

  const loadMembers = async () => {
    if (!team) return;

    setIsLoading(true);
    try {
      const teamId = (team as any).id || team._id;
      const data = await getTeamMembers(teamId);
      setMembers(data);
    } catch (error) {
      toast.error("Failed to load team members");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMember = async () => {
    if (!team || !newMemberId.trim()) return;

    setIsAdding(true);
    try {
      const teamId = (team as any).id || team._id;
      await addTeamMember(teamId, newMemberId);
      toast.success("Member added successfully");
      setNewMemberId("");
      loadMembers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add member");
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!team) return;

    setIsRemoving(userId);
    try {
      const teamId = (team as any).id || team._id;
      await removeTeamMember(teamId, userId);
      toast.success("Member removed successfully");
      loadMembers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove member");
    } finally {
      setIsRemoving(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Manage Members - {(team as any)?.team_name  || ""}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Add Member */}
          <div className="space-y-2">
            <Label>Add Team Member</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <AdminSelector
                  value={newMemberId}
                  onChange={(value) => setNewMemberId(value)}
                  placeholder="Search and select a member..."
                />
              </div>
              <Button className="w-full sm:w-auto" onClick={handleAddMember} disabled={isAdding || !newMemberId.trim()}>
                <UserPlus className="h-4 w-4 mr-2" />
                {isAdding ? "Adding..." : "Add"}
              </Button>
            </div>
          </div>

          {/* Members List */}
          <div className="space-y-2">
            <Label>Team Members ({members.length})</Label>
            {isLoading ? (
              <div className="text-center py-4 text-muted-foreground">
                Loading members...
              </div>
            ) : members.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No members in this team yet.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{member.name}</div>
                      <div className="break-all text-sm text-muted-foreground">
                        {member.email}
                      </div>
                      {member.role && (
                        <Badge variant="outline" className="mt-1">
                          {member.role}
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveMember(member.id)}
                      disabled={isRemoving === member.id}
                      className="text-destructive hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
