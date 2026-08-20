# Complaint Management System - Complete Documentation

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Database Models](#database-models)
4. [API Endpoints](#api-endpoints)
5. [Frontend Components](#frontend-components)
6. [Services](#services)
7. [Permission System](#permission-system)
8. [SLA Configuration](#sla-configuration)
9. [Escalation System](#escalation-system)
10. [FCR (First Contact Resolution)](#fcr-first-contact-resolution)
11. [Maintenance Guide](#maintenance-guide)
12. [File Structure](#file-structure)

---

## System Overview

The Complaint Management System is a comprehensive support ticket management solution integrated into the Holy Gift Ecommerce platform. It enables organizations to:

- **Track customer complaints** from creation to resolution
- **Manage specialized teams** with different expertise areas
- **Monitor SLA compliance** with automated warnings
- **Handle escalations** through configurable chains
- **Process FCR tickets** for quick resolution
- **Generate performance reports** for teams and agents

### Key Features

- **Multi-tier support**: Complaints, FCR tickets, Team management, Dashboard
- **SLA Tracking**: Automatic deadline calculation with warning thresholds
- **Escalation Chains**: Configurable multi-level escalation with email notifications
- **Real-time Assignment**: Auto-assignment to available agents
- **Customer History**: Track all interactions per customer
- **Activity Logging**: Full audit trail for all actions

---

## Architecture

### Technology Stack

```
Frontend: React/Next.js (Client Components)
Backend: Next.js API Routes (Server Actions)
Database: MongoDB (Mongoose ODM)
Authentication: NextAuth.js
Notifications: Email Service Integration
```

### System Flow

```
Customer Complaint → Team Assignment → Agent Assignment → Resolution/Close
                    ↓
              SLA Monitoring → Escalation (if breached)
                    ↓
              Email Notifications
```

### Request Flow

```
User Action → Permission Check → API Route → Service Layer → Database
                                    ↓
                            Activity Logging
                                    ↓
                            Email Notification
```

---

## Database Models

### 1. SupportModel (Complaint/FCR Tickets)

**Location**: `src/features/admin/support/support/schema/support.schema.ts`

**Fields**:
```typescript
{
  ticket_number: string;           // Unique ticket ID (e.g., "CMP-2024-001")
  ticket_type: "complaint" | "fcr";
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  sla_priority: "normal" | "urgent" | "critical";
  
  // Team Assignment
  complaint_team: ObjectId;        // Reference to ComplaintTeam
  assign_to: ObjectId;             // Assigned agent
  assign_by: ObjectId;             // Who assigned
  
  // SLA Tracking
  sla_deadline: Date;
  sla_response_deadline: Date;
  sla_breach_at: Date;
  sla_warning_sent: boolean;
  sla_warning_level: number;
  
  // Escalation
  escalation_level: number;        // 0=None, 1, 2, 3...
  escalation_history: Array;
  
  // Resolution
  resolved_at: Date;
  resolved_by: ObjectId;
  resolution_notes: string;
  
  // Customer Satisfaction
  customer_satisfied: boolean;
  customer_feedback: string;
  
  // Communications
  communications: Array<{
    message: string;
    sent_by: ObjectId;
    is_internal: boolean;
    sent_at: Date;
  }>;
}
```

### 2. ComplaintTeamModel

**Location**: `src/features/admin/support/complaintTeam/schema/complaintTeam.schema.ts`

**Fields**:
```typescript
{
  team_name: string;
  team_code: string;              // e.g., "BILL-00123"
  team_description: string;
  team_specialization: "general" | "billing" | "technical" | 
                      "shipping" | "product" | "refund" | "other";
  team_leader: ObjectId;          // Reference to Admin
  team_members: Array<{
    agent: ObjectId;
    role_in_team: "agent" | "senior_agent";
    joined_at: Date;
    active: boolean;
  }>;
  
  // SLA Configuration (per team)
  sla_config: {
    critical_hours: number;        // Default: 4
    urgent_hours: number;          // Default: 24
    normal_hours: number;          // Default: 72
  };
  
  // Escalation Configuration
  escalation_config: {
    level_1_hours: number;         // Default: 2
    level_2_hours: number;         // Default: 3
    level_3_hours: number;         // Default: 4
    auto_escalate: boolean;        // Default: true
  };
  
  escalation_chain: ObjectId;      // Reference to EscalationChain
  status: "active" | "inactive";
}
```

### 3. EscalationChainModel

**Location**: `src/features/admin/support/complaint/escalationChain/schema/escalationChain.schema.ts`

**Fields**:
```typescript
{
  name: string;
  description: string;
  team: ObjectId;                  // Reference to ComplaintTeam
  levels: Array<{
    level: number;                 // 1, 2, 3...
    name: string;                  // e.g., "Team Lead", "Manager"
    assigned_to: ObjectId;        // Who receives escalation
    email: string;                 // Notification email
    auto_notify_hours: number;    // Hours before deadline to notify
    sla_response_hours: number;   // Expected response time
  }>;
  is_active: boolean;
}
```

### 4. SLAConfigurationModel

**Location**: `src/features/admin/support/slaConfiguration/schema/slaConfiguration.schema.ts`

**Fields**:
```typescript
{
  name: string;
  description: string;
  is_default: boolean;
  is_active: boolean;
  
  sla_rules: Array<{
    complaint_category: ObjectId;
    priority: "critical" | "urgent" | "normal";
    response_time_hours: number;
    resolution_time_hours: number;
    working_hours_only: boolean;
  }>;
  
  escalation_rules: Array<{
    condition: "overdue" | "customer_escalation" | 
               "high_priority" | "sla_warning";
    escalate_to: "team_lead" | "manager" | "director";
    auto_escalate: boolean;
    notify_recipients: string[];
  }>;
  
  working_hours: {
    start: string;                 // "09:00"
    end: string;                   // "18:00"
    working_days: number[];        // [1,2,3,4,5,6] Mon-Sat
    timezone: string;              // "Asia/Dhaka"
  };
  
  warning_thresholds: {
    first_warning: number;          // Default: 50%
    second_warning: number;         // Default: 75%
    critical_warning: number;        // Default: 90%
  };
}
```

---

## API Endpoints

### Complaint CRUD

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/complaints` | List complaints with filters |
| GET | `/api/admin/complaints/[id]` | Get single complaint |
| POST | `/api/admin/complaints` | Create new complaint |
| PUT | `/api/admin/complaints/[id]` | Update complaint |
| DELETE | `/api/admin/complaints/[id]` | Delete complaint |

### Complaint Actions

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/complaints/[id]/resolve` | Resolve complaint |
| POST | `/api/admin/complaints/[id]/close` | Close complaint |
| POST | `/api/admin/complaints/[id]/assign` | Assign to agent/team |
| POST | `/api/admin/complaints/[id]/escalate` | Escalate complaint |
| POST | `/api/admin/complaints/[id]/communicate` | Add communication |
| GET | `/api/admin/complaints/[id]/communications` | Get communications |

### Dashboard & Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/complaints/dashboard` | Dashboard overview |
| GET | `/api/admin/complaints/performance/teams` | Team performance |
| GET | `/api/admin/complaints/performance/agents` | Agent performance |
| GET | `/api/admin/complaints/reports/sla` | SLA compliance report |
| GET | `/api/admin/complaints/reports/escalations` | Escalation report |

### Teams Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/complaint-teams` | List all teams |
| GET | `/api/admin/complaint-teams/[id]` | Get team details |
| POST | `/api/admin/complaint-teams` | Create team |
| PUT | `/api/admin/complaint-teams/[id]` | Update team |
| DELETE | `/api/admin/complaint-teams/[id]` | Delete team |
| GET | `/api/admin/complaint-teams/[id]/members` | Get team members |
| POST | `/api/admin/complaint-teams/[id]/members` | Add member |
| DELETE | `/api/admin/complaint-teams/[id]/members/[userId]` | Remove member |
| GET | `/api/admin/complaint-teams/[id]/performance` | Team performance |

### FCR (First Contact Resolution)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/fcr` | List FCR tickets |
| GET | `/api/admin/fcr/[id]` | Get FCR ticket |
| POST | `/api/admin/fcr` | Create FCR ticket |
| PUT | `/api/admin/fcr/[id]` | Update FCR ticket |
| DELETE | `/api/admin/fcr/[id]` | Delete FCR ticket |
| POST | `/api/admin/complaints/[id]/fcr-resolve` | Quick resolve FCR |
| POST | `/api/admin/complaints/[id]/convert-to-complaint` | Convert to complaint |
| GET | `/api/admin/fcr/statistics` | FCR statistics |
| GET | `/api/admin/fcr/performance` | FCR performance metrics |

### SLA & Escalation

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/complaints/escalation-levels?team_id={id}` | Get escalation levels for team |
| GET | `/api/admin/complaints/[id]/escalation-history` | Get escalation history |
| GET | `/api/admin/complaints/sla/breaches` | Get SLA breaches |
| GET | `/api/admin/complaints/sla/monitoring` | SLA monitoring data |
| GET | `/api/admin/complaints/sla/dashboard` | SLA dashboard data |

### Utilities

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/complaints/agents` | Get all admin users |
| GET | `/api/admin/complaints/available-agents?team_id={id}` | Get available agents |
| GET | `/api/admin/complaints/customer/[phone]` | Customer complaint history |

---

## Frontend Components

### Main Page

**Location**: `src/app/(admin)/admin/complaints/page.tsx`

Main entry point that renders the complaint management system with 4 tabs:
- **Complaints**: Ticket list and management
- **FCR**: First Contact Resolution tickets
- **Teams**: Team management
- **Dashboard**: Analytics and reports

### Component Structure

```
src/features/admin/support/complaint/components/
├── ComplaintPage.tsx              # Main container with tabs
├── ComplaintTicketsTab.tsx        # Complaint ticket list
├── FCRTab.tsx                     # FCR ticket list
├── ComplaintTeamsTab.tsx          # Team management
├── ComplaintDashboardTab.tsx      # Dashboard analytics
│
├── CreateComplaintDialog.tsx      # Create complaint form
├── EditComplaintDialog.tsx         # Edit complaint (with dynamic escalation)
├── ViewComplaintDialog.tsx         # View complaint details
├── ResolveComplaintDialog.tsx      # Resolve complaint form
├── CloseComplaintDialog.tsx        # Close complaint form
├── AssignComplaintDialog.tsx       # Assign to agent/team
├── EscalateComplaintDialogV2.tsx   # Escalation dialog (v2 with chains)
│
├── CreateFCRDialog.tsx             # Create FCR ticket
├── FCRQuickResolveDialog.tsx       # Quick resolve FCR
├── ViewFCRDialog.tsx               # View FCR details
│
├── CreateTeamDialog.tsx            # Create team form
├── EditTeamDialog.tsx              # Edit team form
├── TeamMembersDialog.tsx           # Manage team members
├── EscalationChainDialog.tsx       # Configure escalation chain
│
├── ComplaintDataTable.tsx          # Main data table
├── ComplaintFilters.tsx            # Filter controls
├── ComplaintSummary.tsx            # Summary cards
├── EscalationTimeline.tsx          # Escalation timeline view
│
├── DeleteConfirmDialog.tsx        # Generic delete confirmation
├── AdminSelector.tsx               # Admin user selector
├── SLAConfigDialog.tsx             # SLA configuration dialog
└── FCRTicketsTable.tsx            # FCR table component
```

---

## Services

### 1. Notification Service

**Location**: `src/features/admin/support/complaint/services/notificationService.ts`

Handles all email notifications for the complaint system.

**Key Functions**:
```typescript
// Send escalation notification
sendEscalationNotification(data: {
  complaint_id: string;
  ticket_number: string;
  customer_name: string;
  priority: string;
  escalation_reason: string;
  from_level: number;
  to_level: number;
  escalated_by: string;
  escalated_to: NotificationRecipient;
  previous_assignee?: NotificationRecipient;
})

// Get notification recipient details
getNotificationRecipient(userId: string): Promise<NotificationRecipient>

// Send SLA warning emails
sendSLAWarningEmail(...)

// Send assignment notification
sendAssignmentNotification(...)
```

### 2. Assignment Service

**Location**: `src/features/admin/support/complaint/services/assignmentService.ts`

Handles automatic assignment logic.

**Key Functions**:
```typescript
autoAssignComplaint(complaint: any): Promise<string> // Returns assigned agent ID
getAvailableAgents(teamId: string): Promise<Agent[]>
assignToAgent(complaintId: string, agentId: string)
```

### 3. SLA Service

**Location**: `src/features/admin/support/complaint/services/slaService.ts`

Calculates and manages SLA deadlines.

**Key Functions**:
```typescript
calculateSLADeadline(teamId: string, slaPriority: string): Date
checkSLABreach(complaint: any): boolean
getSLAWarnings(): Promise<any[]>
```

### 4. Escalation Service V2

**Location**: `src/features/admin/support/complaint/services/escalationServiceV2.ts`

Handles escalation based on EscalationChain.

**Key Functions**:
```typescript
escalateComplaint(complaintId: string, level: number, reason: string)
getEscalationChain(teamId: string): Promise<EscalationChain>
autoEscalateIfBreached(): Promise<void> // Cron job
```

### 5. Dashboard Service

**Location**: `src/features/admin/support/complaint/services/dashboardService.ts`

Aggregates data for dashboard analytics.

**Key Functions**:
```typescript
getDashboardOverview(dateRange?: string): Promise<DashboardOverview>
getTeamPerformanceMetrics(teamId: string, period: string)
getSLAReports(startDate: Date, endDate: Date)
```

### 6. FCR Service

**Location**: `src/features/admin/support/complaint/services/fcrService.ts`

Handles FCR-specific operations.

**Key Functions**:
```typescript
quickResolveFCR(fcrId: string, data: FCRResolveForm)
convertToComplaint(fcrId: string, reason: string)
getFCRStatistics(period: string)
```

---

## Permission System

### Permission Constants

**Location**: `src/features/admin/permission/lib/constants.ts`

```typescript
COMPLAINT: {
  VIEW: "COMPLAINT_VIEW"
  VIEW_OWN: "COMPLAINT_VIEW_OWN"
  VIEW_ALL: "COMPLAINT_VIEW_ALL"
  CREATE: "COMPLAINT_CREATE"
  EDIT: "COMPLAINT_EDIT"
  DELETE: "COMPLAINT_DELETE"
  BULK_DELETE: "COMPLAINT_BULK_DELETE"
  RESOLVE: "COMPLAINT_RESOLVE"
  CLOSE: "COMPLAINT_CLOSE"
  ASSIGN: "COMPLAINT_ASSIGN"
  REASSIGN: "COMPLAINT_REASSIGN"
  ESCALATE: "COMPLAINT_ESCALATE"
  COMMUNICATE: "COMPLAINT_COMMUNICATE"
  VIEW_COMMUNICATIONS: "COMPLAINT_VIEW_COMMUNICATIONS"
  VIEW_CUSTOMER_HISTORY: "COMPLAINT_VIEW_CUSTOMER_HISTORY"
  EXPORT: "COMPLAINT_EXPORT"
  VIEW_REPORTS: "COMPLAINT_VIEW_REPORTS"
}

COMPLAINT_TEAM: {
  VIEW: "COMPLAINT_TEAM_VIEW"
  CREATE: "COMPLAINT_TEAM_CREATE"
  EDIT: "COMPLAINT_TEAM_EDIT"
  DELETE: "COMPLAINT_TEAM_DELETE"
  VIEW_MEMBERS: "COMPLAINT_TEAM_VIEW_MEMBERS"
  ADD_MEMBERS: "COMPLAINT_TEAM_ADD_MEMBERS"
  REMOVE_MEMBERS: "COMPLAINT_TEAM_REMOVE_MEMBERS"
  VIEW_PERFORMANCE: "COMPLAINT_TEAM_VIEW_PERFORMANCE"
}

COMPLAINT_SLA: {
  VIEW_CONFIG: "COMPLAINT_SLA_VIEW_CONFIG"
  MANAGE_CONFIG: "COMPLAINT_SLA_MANAGE_CONFIG"
  VIEW_BREACHES: "COMPLAINT_SLA_VIEW_BREACHES"
  VIEW_WARNINGS: "COMPLAINT_SLA_VIEW_WARNINGS"
}

COMPLAINT_DASHBOARD: {
  VIEW: "COMPLAINT_DASHBOARD_VIEW"
  VIEW_ANALYTICS: "COMPLAINT_DASHBOARD_VIEW_ANALYTICS"
  VIEW_PERFORMANCE: "COMPLAINT_DASHBOARD_VIEW_PERFORMANCE"
}

FCR: {
  VIEW: "FCR_VIEW"
  CREATE: "FCR_CREATE"
  QUICK_RESOLVE: "FCR_QUICK_RESOLVE"
  CONVERT_TO_COMPLAINT: "FCR_CONVERT_TO_COMPLAINT"
  DELETE: "FCR_DELETE"
  VIEW_STATISTICS: "FCR_VIEW_STATISTICS"
}
```

### Permission Checkers

**Location**: `src/features/admin/support/complaint/lib/permissions/complaintPermissions.ts`

```typescript
// Usage in API routes
await requireCreateComplaint()
await requireEditComplaint()
await requireDeleteComplaint()
await requireResolveComplaint()
await requireEscalateComplaint()
await requireManageTeams()
await requireViewDashboard()

// Check functions (return boolean)
canViewComplaints()
canCreateComplaint()
canEditComplaint()
canDeleteComplaint()
// ... etc
```

---

## SLA Configuration

### SLA Priority Levels

| Priority | Description | Default Hours |
|----------|-------------|---------------|
| Critical | Urgent issues requiring immediate attention | 4 hours |
| Urgent | High priority issues | 24 hours |
| Normal | Standard complaints | 72 hours |

### SLA Warning Thresholds

| Threshold | Default | Action |
|-----------|---------|--------|
| First Warning | 50% of SLA elapsed | Email to assigned agent |
| Second Warning | 75% of SLA elapsed | Email to agent + team lead |
| Critical Warning | 90% of SLA elapsed | Email to team lead + manager |

### SLA Breach Handling

When SLA is breached:
1. `sla_breach_at` field is set to current timestamp
2. Email notification sent to assigned agent and team lead
3. If `auto_escalate` is enabled, complaint is escalated to next level

---

## Escalation System

### Escalation Chain Structure

```
Level 1 → Level 2 → Level 3
  ↓         ↓         ↓
Team Lead  Manager  Director
```

### Escalation Flow

1. **Manual Escalation**: Admin initiates via "Escalate" button
2. **Auto Escalation**: Triggered when SLA is breached (if enabled)
3. **Email Notifications**: Sent to escalation target and previous assignee

### Dynamic Escalation Levels

When editing a complaint, escalation levels are fetched dynamically based on the selected team:

```typescript
// API Endpoint
GET /api/admin/complaints/escalation-levels?team_id={team_id}

// Returns
{
  success: true,
  data: {
    chain_name: "Default Escalation Chain",
    levels: [
      {
        level: 1,
        name: "Team Lead",
        assigned_to: { _id, name, email, role },
        email: "lead@example.com",
        auto_notify_hours: 2,
        sla_response_hours: 4
      },
      // ... more levels
    ]
  }
}
```

### Escalation Auto-Assignment

When escalation level changes:
1. New assignee is set to the escalation target
2. Previous assignee is notified via email
3. Escalation history is updated

---

## FCR (First Contact Resolution)

### What is FCR?

FCR tickets are designed for quick resolution of simple customer issues that don't require full investigation. Key characteristics:

- **Quick Resolution**: Target resolution under 15 minutes
- **Simple Issues**: FAQ-type questions, basic clarifications
- **Conversion**: Can be converted to full complaint if needed

### FCR vs Complaint

| Feature | FCR | Complaint |
|---------|-----|-----------|
| Resolution Time | < 15 min target | Based on SLA |
| Required Fields | Basic info | Full details + category |
| Team Assignment | Optional | Required |
| Escalation | No | Yes |
| SLA Tracking | No | Yes |

### FCR Workflow

```
Create FCR → Quick Resolve OR Convert to Complaint
              ↓
         Mark Customer Satisfaction
```

---

## Maintenance Guide

### Adding New Features

#### 1. Adding a New Field to Complaint

**Step 1**: Update the type definition
```typescript
// src/features/admin/support/complaint/types/complaint.types.ts
export interface Complaint {
  // ... existing fields
  new_field: string;
}
```

**Step 2**: Update the database schema
```typescript
// src/features/admin/support/support/schema/support.schema.ts
const supportSchema = new Schema({
  // ... existing fields
  new_field: {
    type: String,
    required: false,
  },
});
```

**Step 3**: Update the API route (if needed)
```typescript
// src/app/api/admin/complaints/route.ts
const allowedUpdates = [
  // ... existing fields
  "new_field",
];
```

**Step 4**: Update the frontend form/dialog
```typescript
// src/features/admin/support/complaint/components/CreateComplaintDialog.tsx
// Add the new field to the form
```

#### 2. Adding a New API Endpoint

**Step 1**: Create the route file
```typescript
// src/app/api/admin/complaints/custom-action/route.ts
import type { NextRequest } from "next/server";
import { requireCreateComplaint } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";

export async function POST(request: NextRequest) {
  await requireCreateComplaint();
  // Your logic here
}
```

**Step 2**: Add API function to client
```typescript
// src/features/admin/support/complaint/lib/api/complaintApi.ts
export async function customAction(data: any) {
  const response = await fetch(`${API_BASE}/complaints/custom-action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  // ... handle response
}
```

#### 3. Adding a New Permission

**Step 1**: Add to permission constants
```typescript
// src/features/admin/permission/lib/constants.ts
COMPLAINT: {
  // ... existing permissions
  NEW_ACTION: "COMPLAINT_NEW_ACTION",
}
```

**Step 2**: Add permission checker
```typescript
// src/features/admin/support/complaint/lib/permissions/complaintPermissions.ts
export async function canNewAction(): Promise<boolean> {
  return await hasPermission(PERMISSIONS.COMPLAINT.NEW_ACTION as any);
}

export async function requireNewAction(): Promise<void> {
  if (!(await canNewAction())) {
    throw new AuthorizationError("You don't have permission");
  }
}
```

**Step 3**: Use in API route
```typescript
await requireNewAction();
```

### Modifying Escalation Logic

**Location**: `src/features/admin/support/complaint/services/escalationServiceV2.ts`

To modify escalation behavior:
1. Update the `escalateComplaint` function
2. Modify `autoEscalateIfBreached` for auto-escalation rules
3. Update email templates in `notificationService.ts`

### Modifying SLA Calculation

**Location**: `src/features/admin/support/complaint/services/slaService.ts`

To modify SLA deadline calculation:
1. Update `calculateSLADeadline` function
2. Modify `checkSLABreach` for breach detection logic
3. Update warning thresholds in team SLA config

### Database Migrations

For schema changes, consider using:

```typescript
// Migration script example
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "...";

export async function migrateAddNewField() {
  await connectToDatabase();
  
  // Add field to all existing documents
  await SupportModel.updateMany(
    { ticket_type: "complaint" },
    { 
      $set: { new_field: "default_value" }
    }
  );
}
```

### Email Template Customization

**Location**: `src/features/admin/support/complaint/services/notificationService.ts`

Email templates are defined as strings in this file. To customize:

1. Find the relevant email function (e.g., `sendEscalationNotification`)
2. Modify the HTML email body
3. Ensure placeholders like `{customer_name}` are preserved

### Troubleshooting

#### Escalation levels not showing in dropdown

**Check**:
1. Team has an active escalation chain configured
2. Escalation chain has levels defined
3. API endpoint `/api/admin/complaints/escalation-levels?team_id={id}` returns data

#### Email notifications not sending

**Check**:
1. Email service is configured in environment variables
2. Notification recipient has valid email
3. Check server logs for email service errors

#### SLA warnings not triggering

**Check**:
1. SLA monitoring cron job is running
2. Complaint has valid `sla_deadline`
3. Warning thresholds are properly configured

---

## File Structure

### Backend API Routes

```
src/app/api/admin/
├── complaints/
│   ├── route.ts                          # List, Create complaints
│   ├── [id]/
│   │   ├── route.ts                      # Get, Update, Delete
│   │   ├── resolve/route.ts              # Resolve action
│   │   ├── close/route.ts                # Close action
│   │   ├── assign/route.ts               # Assign action
│   │   ├── escalate/route.ts             # Escalate action
│   │   ├── communicate/route.ts          # Add communication
│   │   ├── communications/route.ts       # Get communications
│   │   ├── fcr-resolve/route.ts          # FCR quick resolve
│   │   ├── convert-to-complaint/route.ts # FCR to complaint
│   │   └── escalation-history/route.ts   # Get escalation history
│   ├── escalation-levels/route.ts        # Get escalation levels by team
│   ├── customer/[phone]/route.ts         # Customer history
│   ├── agents/route.ts                   # Get all admins
│   ├── available-agents/route.ts         # Get available agents
│   ├── dashboard/route.ts                # Dashboard data
│   ├── performance/
│   │   ├── teams/route.ts                # Team performance
│   │   └── agents/route.ts               # Agent performance
│   ├── reports/
│   │   ├── sla/route.ts                  # SLA reports
│   │   └── escalations/route.ts          # Escalation reports
│   └── sla/
│       ├── breaches/route.ts             # SLA breaches
│       ├── monitoring/route.ts           # SLA monitoring
│       └── dashboard/route.ts            # SLA dashboard
│
├── complaint-teams/
│   ├── route.ts                          # List, Create teams
│   └── [id]/
│       ├── route.ts                      # Get, Update, Delete
│       ├── members/route.ts              # Get, Add, Remove members
│       └── performance/route.ts           # Team performance
│
├── fcr/
│   ├── route.ts                          # List FCR tickets
│   ├── [id]/route.ts                     # Get, Update, Delete
│   ├── statistics/route.ts               # FCR statistics
│   └── performance/route.ts              # FCR performance
│
└── sla-configs/
    ├── route.ts                          # List, Create SLA configs
    └── [id]/route.ts                     # Get, Update, Delete
```

### Frontend Components

```
src/features/admin/support/
├── complaint/
│   ├── components/
│   │   ├── ComplaintPage.tsx             # Main container
│   │   ├── ComplaintTicketsTab.tsx       # Complaint tab
│   │   ├── FCRTab.tsx                    # FCR tab
│   │   ├── ComplaintTeamsTab.tsx         # Teams tab
│   │   ├── ComplaintDashboardTab.tsx     # Dashboard tab
│   │   │
│   │   ├── CreateComplaintDialog.tsx
│   │   ├── EditComplaintDialog.tsx       # ⚠️ Dynamic escalation levels
│   │   ├── ViewComplaintDialog.tsx
│   │   ├── ResolveComplaintDialog.tsx
│   │   ├── CloseComplaintDialog.tsx
│   │   ├── AssignComplaintDialog.tsx
│   │   ├── EscalateComplaintDialogV2.tsx # ⚠️ V2 with chains
│   │   │
│   │   ├── CreateFCRDialog.tsx
│   │   ├── FCRQuickResolveDialog.tsx
│   │   ├── ViewFCRDialog.tsx
│   │   │
│   │   ├── CreateTeamDialog.tsx
│   │   ├── EditTeamDialog.tsx
│   │   ├── TeamMembersDialog.tsx
│   │   ├── EscalationChainDialog.tsx     # ⚠️ Configure chains
│   │   │
│   │   ├── ComplaintDataTable.tsx
│   │   ├── ComplaintFilters.tsx
│   │   ├── ComplaintSummary.tsx
│   │   ├── EscalationTimeline.tsx
│   │   └── FCRTicketsTable.tsx
│   │
│   ├── services/
│   │   ├── notificationService.ts        # ⚠️ Email notifications
│   │   ├── assignmentService.ts          # Auto-assignment
│   │   ├── slaService.ts                  # SLA calculations
│   │   ├── escalationServiceV2.ts         # Escalation logic
│   │   ├── dashboardService.ts            # Dashboard data
│   │   └── fcrService.ts                  # FCR operations
│   │
│   ├── lib/
│   │   ├── api/
│   │   │   ├── complaintApi.ts            # Client API functions
│   │   │   └── getComplaintsServer.ts     # Server-side fetch
│   │   └── permissions/
│   │       └── complaintPermissions.ts     # Permission checkers
│   │
│   ├── escalationChain/
│   │   ├── schema/escalationChain.schema.ts
│   │   └── types/escalationChain.types.ts
│   │
│   ├── types/
│   │   └── complaint.types.ts             # All TypeScript types
│   │
│   └── validation/
│       └── complaint.validation.ts       # Zod schemas
│
├── complaintTeam/
│   ├── schema/complaintTeam.schema.ts
│   └── types/complaintTeam.types.ts
│
└── slaConfiguration/
    ├── schema/slaConfiguration.schema.ts
    └── types/slaConfiguration.types.ts
```

---

## Quick Reference

### Common Update Scenarios

| Task | Files to Modify |
|------|-----------------|
| Add complaint field | `complaint.types.ts`, `support.schema.ts`, dialogs |
| Add API endpoint | `api/admin/complaints/*/route.ts`, `complaintApi.ts` |
| Modify email template | `notificationService.ts` |
| Change SLA calculation | `slaService.ts` |
| Add escalation level | `escalationChain.schema.ts`, dialog |
| Update permissions | `constants.ts`, `complaintPermissions.ts` |

### Key Files for Quick Access

| Purpose | File |
|---------|------|
| All API functions | `complaintApi.ts` |
| All types | `complaint.types.ts` |
| Email templates | `notificationService.ts` |
| Permission checks | `complaintPermissions.ts` |
| SLA logic | `slaService.ts` |
| Escalation logic | `escalationServiceV2.ts` |
| Auto-assignment | `assignmentService.ts` |

---

## Version History

- **v2.0** - Escalation Chain System (Current)
  - Dynamic escalation levels based on team chains
  - Configurable multi-level escalation
  - Email notifications for escalation changes

- **v1.0** - Initial Complaint System
  - Basic complaint CRUD
  - Team management
  - SLA tracking
  - FCR tickets

---

## Support & Maintenance

For questions or issues related to the complaint management system:

1. Check this documentation first
2. Review the relevant service file for the feature
3. Check API route implementation
4. Verify permission configuration
5. Check database schema for field definitions

**Last Updated**: August 2026
