# Complaint System - Quick Reference Guide

## 🚀 Quick Links to Key Files

### Frontend Components
```
src/features/admin/support/complaint/components/
├── ComplaintPage.tsx              # Main page with 4 tabs
├── EditComplaintDialog.tsx       # Edit complaint (dynamic escalation)
├── EscalateComplaintDialogV2.tsx  # Escalation with chains
├── CreateComplaintDialog.tsx     # Create new complaint
├── ComplaintTeamsTab.tsx         # Team management
└── ComplaintDashboardTab.tsx     # Analytics dashboard
```

### Backend Services
```
src/features/admin/support/complaint/services/
├── notificationService.ts         # Email notifications
├── escalationServiceV2.ts        # Escalation logic
├── slaService.ts                  # SLA calculations
├── assignmentService.ts           # Auto-assignment
├── dashboardService.ts            # Dashboard data
└── fcrService.ts                  # FCR operations
```

### Database Schemas
```
src/features/admin/support/
├── support/schema/support.schema.ts              # Complaint/FCR tickets
├── complaintTeam/schema/complaintTeam.schema.ts  # Teams
├── complaint/escalationChain/schema/...           # Escalation chains
└── slaConfiguration/schema/...                   # SLA configs
```

### API Routes
```
src/app/api/admin/
├── complaints/[id]/route.ts        # Get, Update, Delete
├── complaints/[id]/escalate/route.ts
├── complaint-teams/route.ts
└── fcr/route.ts
```

---

## 📝 Common Tasks

### Add a New Field to Complaint

1. **Update Type**: `src/features/admin/support/complaint/types/complaint.types.ts`
   ```typescript
   export interface Complaint {
     new_field: string;
   }
   ```

2. **Update Schema**: `src/features/admin/support/support/schema/support.schema.ts`
   ```typescript
   new_field: { type: String, required: false }
   ```

3. **Update API**: `src/app/api/admin/complaints/[id]/route.ts`
   ```typescript
   const allowedUpdates = [..., "new_field"]
   ```

4. **Update Dialog**: Add field to `CreateComplaintDialog.tsx` or `EditComplaintDialog.tsx`

### Modify Email Templates

**File**: `src/features/admin/support/complaint/services/notificationService.ts`

Find the relevant function and modify the email HTML:
- `sendEscalationNotification` - Escalation emails
- `sendAssignmentNotification` - Assignment emails
- `sendSLAWarningEmail` - SLA warning emails

### Change SLA Calculation

**File**: `src/features/admin/support/complaint/services/slaService.ts`

Modify `calculateSLADeadline()` function.

### Add New Permission

1. **Add to Constants**: `src/features/admin/permission/lib/constants.ts`
   ```typescript
   COMPLAINT: { NEW_ACTION: "COMPLAINT_NEW_ACTION" }
   ```

2. **Add Checker**: `src/features/admin/support/complaint/lib/permissions/complaintPermissions.ts`
   ```typescript
   export async function canNewAction() { ... }
   export async function requireNewAction() { ... }
   ```

---

## 🔑 Key Functions

### Notification Service
```typescript
sendEscalationNotification(data)     // Send escalation email
getNotificationRecipient(userId)    // Get user details
```

### Assignment Service
```typescript
autoAssignComplaint(complaint)       // Auto-assign to agent
getAvailableAgents(teamId)           // Get available agents
```

### SLA Service
```typescript
calculateSLADeadline(teamId, priority)  // Calculate deadline
checkSLABreach(complaint)              // Check if breached
```

### Escalation Service
```typescript
escalateComplaint(id, level, reason)   // Manual escalate
autoEscalateIfBreached()                // Auto escalate (cron)
getEscalationChain(teamId)             // Get chain config
```

---

## 📡 Important API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/admin/complaints/escalation-levels?team_id={id}` | Get escalation levels for team |
| `POST /api/admin/complaints/[id]/escalate` | Escalate complaint |
| `POST /api/admin/complaints/[id]/resolve` | Resolve complaint |
| `GET /api/admin/complaints/dashboard` | Dashboard data |
| `GET /api/admin/complaint-teams` | List all teams |
| `GET /api/admin/complaints/customer/[phone]` | Customer history |

---

## 🔐 Permission Codes

```typescript
// Complaint Actions
COMPLAINT_VIEW          // View complaints
COMPLAINT_CREATE        // Create complaint
COMPLAINT_EDIT          // Edit complaint
COMPLAINT_DELETE        // Delete complaint
COMPLAINT_ESCALATE      // Escalate complaint
COMPLAINT_RESOLVE       // Resolve complaint

// Team Management
COMPLAINT_TEAM_CREATE   // Create team
COMPLAINT_TEAM_EDIT     // Edit team
COMPLAINT_TEAM_DELETE   // Delete team

// Dashboard
COMPLAINT_DASHBOARD_VIEW // View dashboard

// FCR
FCR_CREATE             // Create FCR
FCR_QUICK_RESOLVE      // Quick resolve FCR
```

---

## 🎯 Current Implementation Notes

### Dynamic Escalation Levels (v2.0)

The escalation level dropdown in `EditComplaintDialog.tsx` now:
- Fetches levels dynamically based on selected team
- Shows team name and assigned person for each level
- Auto-resets to level 0 when team changes
- Uses API: `/api/admin/complaints/escalation-levels?team_id={id}`

### Email Notifications

Escalation emails are sent from:
- API Route: `src/app/api/admin/complaints/[id]/route.ts` (PUT handler)
- Service: `notificationService.ts`

Both the new assignee and previous assignee receive notifications.

---

## 🐛 Troubleshooting

| Issue | Check |
|-------|-------|
| Escalation levels not showing | Team has active escalation chain configured |
| Emails not sending | Email service configured in env variables |
| SLA warnings not triggering | Cron job running, valid sla_deadline set |
| Permission denied | User has required permission in role config |

---

**For detailed documentation**, see: [COMPLAINT_SYSTEM_DOCUMENTATION.md](./COMPLAINT_SYSTEM_DOCUMENTATION.md)
