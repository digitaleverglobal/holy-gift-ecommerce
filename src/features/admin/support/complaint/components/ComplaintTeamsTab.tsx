"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Plus, Edit, Trash2, UserPlus, TrendingUp } from "lucide-react";
import { ComplaintTeamsTable } from "./ComplaintTeamsTable";
import { CreateTeamDialog } from "./CreateTeamDialog";
import { EditTeamDialog } from "./EditTeamDialog";
import { TeamMembersDialog } from "./TeamMembersDialog";
import { SLAConfigDialog } from "./SLAConfigDialog";
import { EscalationChainDialog } from "./EscalationChainDialog";
import type { ComplaintTeam } from "../types/complaint.types";
import { getComplaintTeams, deleteComplaintTeam, getEscalationChains } from "../lib/api/complaintApi";
import { toast } from "sonner";

export function ComplaintTeamsTab() {
  const [teams, setTeams] = useState<ComplaintTeam[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingTeam, setEditingTeam] = useState<ComplaintTeam | null>(null);
  const [managingMembersTeam, setManagingMembersTeam] = useState<ComplaintTeam | null>(null);
  const [configuringSLATeam, setConfiguringSLATeam] = useState<ComplaintTeam | null>(null);
  const [configuringEscalationTeam, setConfiguringEscalationTeam] = useState<ComplaintTeam | null>(null);
  const [editingEscalationChain, setEditingEscalationChain] = useState<any>(null);
  const [deletingTeam, setDeletingTeam] = useState<ComplaintTeam | null>(null);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    setIsLoading(true);
    try {
      const data = await getComplaintTeams() as any;
      // Handle various response structures: { data: { teams: [...] } } or { teams: [...] } or [...]
      const teamsArray = Array.isArray(data) ? data : (data?.data?.teams || data?.teams || data?.data || []);

      // Fetch escalation chains to mark which teams have them
      try {
        const chainsResponse = await getEscalationChains({ is_active: true });
        const chains = chainsResponse.chains || [];
        const teamIdsWithChains = new Set(
          chains.map((chain: any) => {
            // team can be: string (unpopulated), or object with _id (populated)
            if (typeof chain.team === 'string') return chain.team;
            return chain.team?._id || chain.team?.id;
          })
        );

        // Mark teams with escalation chains
        const teamsWithChainInfo = teamsArray.map((team: any) => ({
          ...team,
          escalationConfigured: teamIdsWithChains.has(team._id || team.id),
        }));

        setTeams(teamsWithChainInfo);
      } catch (error) {
        console.error("Failed to load escalation chains:", error);
        setTeams(teamsArray);
      }
    } catch (error) {
      toast.error("Failed to load teams");
      setTeams([]); // Ensure teams is always an array on error
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTeam = async (team: ComplaintTeam) => {
    setDeletingTeam(team);
  };

  const handleConfigureEscalation = async (team: ComplaintTeam) => {
    // Check if team already has an escalation chain
    try {
      const response = await getEscalationChains({ team_id: team._id, is_active: true });
      const existingChains = response.chains || [];

      if (existingChains.length > 0) {
        // Load existing chain for editing
        setConfiguringEscalationTeam(team);
        setEditingEscalationChain(existingChains[0]);
      } else {
        // Create new chain
        setConfiguringEscalationTeam(team);
        setEditingEscalationChain(null);
      }
    } catch (error) {
      console.error("Failed to check escalation chains:", error);
      // Still open dialog for creating new chain
      setConfiguringEscalationTeam(team);
      setEditingEscalationChain(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingTeam) return;

    try {
      await deleteComplaintTeam(deletingTeam._id);
      toast.success("Team deactivated successfully");
      setDeletingTeam(null);
      loadTeams();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete team");
    }
  };

  // Calculate summary stats with safe array access
  const summaryStats = {
    total_teams: Array.isArray(teams) ? teams.length : 0,
    active_teams: Array.isArray(teams) ? teams.filter((t: any) => t.is_active || t.status === "active").length : 0,
    total_members: Array.isArray(teams) ? teams.reduce((sum, team: any) => {
      const members = team.team_members || team.members || [];
      // Count only active members
      const activeMembers = members.filter((m: any) => m.active !== false);
      return sum + activeMembers.length;
    }, 0) : 0,
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Teams</p>
              <p className="text-2xl font-bold">{summaryStats.total_teams}</p>
            </div>
            <Users className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        <div className="border-2 border-green-200 rounded-lg p-4 bg-green-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Teams</p>
              <p className="text-2xl font-bold">{summaryStats.active_teams}</p>
            </div>
            <Users className="h-8 w-8 text-green-600" />
          </div>
        </div>
        <div className="border-2 border-purple-200 rounded-lg p-4 bg-purple-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Members</p>
              <p className="text-2xl font-bold">{summaryStats.total_members}</p>
            </div>
            <UserPlus className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold">Complaint Teams</h3>
          <Badge variant="outline">{teams.length} teams</Badge>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          New Team
        </Button>
      </div>

      {/* Teams Table */}
      <ComplaintTeamsTable
        data={teams}
        isLoading={isLoading}
        onEdit={(team) => setEditingTeam(team)}
        onManageMembers={(team) => setManagingMembersTeam(team)}
        onConfigureSLA={(team) => setConfiguringSLATeam(team)}
        onConfigureEscalation={handleConfigureEscalation}
        onDelete={(team) => handleDeleteTeam(team)}
      />

      {/* Create Dialog */}
      {showCreateDialog && (
        <CreateTeamDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          onSuccess={() => {
            setShowCreateDialog(false);
            loadTeams();
          }}
        />
      )}

      {/* Edit Dialog */}
      {editingTeam && (
        <EditTeamDialog
          team={editingTeam}
          open={!!editingTeam}
          onOpenChange={(open) => !open && setEditingTeam(null)}
          onSuccess={() => {
            setEditingTeam(null);
            loadTeams();
          }}
        />
      )}

      {/* Members Dialog */}
      {managingMembersTeam && (
        <TeamMembersDialog
          team={managingMembersTeam}
          open={!!managingMembersTeam}
          onOpenChange={(open) => !open && setManagingMembersTeam(null)}
          onSuccess={() => {
            setManagingMembersTeam(null);
            loadTeams();
          }}
        />
      )}

      {/* SLA Configuration Dialog */}
      {configuringSLATeam && (
        <SLAConfigDialog
          team={configuringSLATeam}
          open={!!configuringSLATeam}
          onOpenChange={(open) => !open && setConfiguringSLATeam(null)}
          onSuccess={() => {
            setConfiguringSLATeam(null);
            loadTeams();
          }}
        />
      )}

      {/* Escalation Chain Configuration Dialog */}
      {configuringEscalationTeam && (
        <EscalationChainDialog
          team={configuringEscalationTeam}
          open={!!configuringEscalationTeam}
          onOpenChange={(open) => {
            if (!open) {
              setConfiguringEscalationTeam(null);
              setEditingEscalationChain(null);
            }
          }}
          onSuccess={() => {
            setConfiguringEscalationTeam(null);
            setEditingEscalationChain(null);
            loadTeams();
          }}
          editingChain={editingEscalationChain}
        />
      )}

      {/* Deactivation Confirmation Dialog */}
      {deletingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-3 w-full max-w-md rounded-lg bg-white p-4 sm:mx-4 sm:p-6">
            <h3 className="mb-2 text-lg font-semibold">Deactivate Team</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Deactivate "{deletingTeam.team_name}"? It will be hidden from active teams, but its complaint history will be preserved. Creating the same team code later will restore it.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setDeletingTeam(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete}>
                Deactivate Team
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
