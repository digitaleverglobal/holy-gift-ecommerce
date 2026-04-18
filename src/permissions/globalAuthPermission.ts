<<<<<<< HEAD
import { Admin } from "@/features/admin/employees/types/employee";

type Role = "admin" | "employee" | "hr" | "accountant";

type PermissionCheck<Key extends keyof Permissions> =
  | boolean
  | ((user: Partial<Admin>, data: Permissions[Key]["dataType"]) => boolean);

type RolesWithPermissions = {
  [R in Role]: Partial<{
    [Key in keyof Permissions]: Partial<{
      [Action in Permissions[Key]["action"]]: PermissionCheck<Key>;
    }>;
  }>;
};

export type Permissions = {
  // Resource || feature: Employee
  dashboard: {
    dataType: HTMLElement;
    action: "view";
  };
  employees: {
    dataType: HTMLElement;
    action: "view";
  };
  calendar: {
    dataType: HTMLElement;
    action: "view";
  };
  attendance: {
    dataType: HTMLElement;
    action: "view";
  };
  leave: {
    dataType: Partial<Admin>;
    action: "view";
  };
  leaveCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  leaveApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  leaveView: {
    dataType: HTMLElement;
    action: "view";
  };
  bill: {
    dataType: HTMLElement;
    action: "view";
  };
  billCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  billApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  billView: {
    dataType: HTMLElement;
    action: "view";
  };
  travel: {
    dataType: HTMLElement;
    action: "view";
  };
  travelCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  travelApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  travelView: {
    dataType: HTMLElement;
    action: "view";
  };
  purchase: {
    dataType: HTMLElement;
    action: "view";
  };
  purchaseCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  purchaseApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  purchaseView: {
    dataType: HTMLElement;
    action: "view";
  };
  payroll: {
    dataType: HTMLElement;
    action: "view";
  };
  report: {
    dataType: HTMLElement;
    action: "view";
  };
  reportIncident: {
    dataType: HTMLElement;
    action: "view";
  };
  tracking: {
    dataType: HTMLElement;
    action: "view";
  };
  assetTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  accountsTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  banksTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  expensesTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  liabilityTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  equityTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  incomeTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  admin: {
    dataType: HTMLElement;
    action: "view";
  };
  role: {
    dataType: HTMLElement;
    action: "view";
  };
  department: {
    dataType: HTMLElement;
    action: "view";
  };
  workType: {
    dataType: HTMLElement;
    action: "view";
  };
  designation: {
    dataType: HTMLElement;
    action: "view";
  };
  employmentStatus: {
    dataType: Partial<Admin>;
    action: "view";
  };
  leaveType: {
    dataType: HTMLElement;
    action: "view";
  };
  benefits: {
    dataType: HTMLElement;
    action: "view";
  };
  expenseCategory: {
    dataType: HTMLElement;
    action: "view";
  };
  teams: {
    dataType: HTMLElement;
    action: "view";
  };
  forms: {
    dataType: HTMLElement;
    action: "view";
  };
  announcements: {
    dataType: HTMLElement;
    action: "view";
  };
  ipLogs: {
    dataType: HTMLElement;
    action: "view";
  };
  currency: {
    dataType: HTMLElement;
    action: "view";
  };
  exitReason: {
    dataType: HTMLElement;
    action: "view";
  };
  support: {
    dataType: HTMLElement;
    action: "view";
  };
  supportCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  supportResolve: {
    dataType: HTMLElement;
    action: "view";
  };
  supportView: {
    dataType: HTMLElement;
    action: "view";
  };
};

const ROLES = {
  // Role based permissions
  admin: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    leaveView: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    billView: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    travelView: {
      view: true,
    },
    payroll: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: true,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    tracking: {
      view: true,
    },
    assetTracking: {
      view: true,
    },
    accountsTracking: {
      view: true,
    },
    banksTracking: {
      view: true,
    },
    expensesTracking: {
      view: true,
    },
    liabilityTracking: {
      view: true,
    },
    equityTracking: {
      view: true,
    },
    incomeTracking: {
      view: true,
    },
    admin: {
      view: true,
    },
    role: {
      view: true,
    },
    department: {
      view: true,
    },
    designation: {
      view: true,
    },
    employmentStatus: {
      view: true,
    },
    leaveType: {
      view: true,
    },
    benefits: {
      view: true,
    },
    expenseCategory: {
      view: true,
    },
    workType: {
      view: true,
    },
    teams: {
      view: true,
    },
    forms: {
      view: true,
    },
    announcements: {
      view: true,
    },
    ipLogs: {
      view: true,
    },
    currency: {
      view: true,
    },
    exitReason: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
    supportResolve: {
      view: true,
    },
    supportView: {
      view: true,
    },
  },
  employee: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    payroll: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: false,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
  },
  hr: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    leaveView: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    billView: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    travelView: {
      view: true,
    },
    payroll: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: true,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    tracking: {
      view: true,
    },
    assetTracking: {
      view: true,
    },
    expensesTracking: {
      view: true,
    },
    admin: {
      view: true,
    },

    teams: {
      view: true,
    },
    forms: {
      view: true,
    },
    announcements: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
    supportResolve: {
      view: true,
    },
    supportView: {
      view: true,
    },
  },
  accountant: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    billView: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: true,
    },
    payroll: {
      view: true,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    tracking: {
      view: true,
    },
    assetTracking: {
      view: true,
    },
    accountsTracking: {
      view: true,
    },
    banksTracking: {
      view: true,
    },
    expensesTracking: {
      view: true,
    },
    liabilityTracking: {
      view: true,
    },
    equityTracking: {
      view: true,
    },
    incomeTracking: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
    supportResolve: {
      view: true,
    },
    supportView: {
      view: true,
    },
  },
} as const satisfies RolesWithPermissions;

export function hasPermission<Resource extends keyof Permissions>(
  user: Partial<Admin>,
  resource: Resource,
  action: Permissions[Resource]["action"],
  data?: Permissions[Resource]["dataType"]
): boolean {
  if (!user) {
    return false;
  }
  // Get the user's role
  const userRole = user.role as keyof typeof ROLES;

  // Check if the role exists in ROLES and has permissions for the resource and action
  const rolePermissions = (ROLES as RolesWithPermissions)[userRole]?.[
    resource
  ]?.[action];
  if (rolePermissions == null) return false; // If no permission is defined, deny by default
  if (typeof rolePermissions === "boolean") {
    return rolePermissions; // Return true/false directly if it's a boolean
  }

  // If permission is a function, evaluate it with user and data
  return data != null && rolePermissions(user, data);
}
=======
import { Admin } from "@/features/admin/employees/types/employee";

type Role = "admin" | "employee" | "hr" | "accountant";

type PermissionCheck<Key extends keyof Permissions> =
  | boolean
  | ((user: Partial<Admin>, data: Permissions[Key]["dataType"]) => boolean);

type RolesWithPermissions = {
  [R in Role]: Partial<{
    [Key in keyof Permissions]: Partial<{
      [Action in Permissions[Key]["action"]]: PermissionCheck<Key>;
    }>;
  }>;
};

export type Permissions = {
  // Resource || feature: Employee
  dashboard: {
    dataType: HTMLElement;
    action: "view";
  };
  employees: {
    dataType: HTMLElement;
    action: "view";
  };
  calendar: {
    dataType: HTMLElement;
    action: "view";
  };
  attendance: {
    dataType: HTMLElement;
    action: "view";
  };
  leave: {
    dataType: Partial<Admin>;
    action: "view";
  };
  leaveCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  leaveApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  leaveView: {
    dataType: HTMLElement;
    action: "view";
  };
  bill: {
    dataType: HTMLElement;
    action: "view";
  };
  billCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  billApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  billView: {
    dataType: HTMLElement;
    action: "view";
  };
  travel: {
    dataType: HTMLElement;
    action: "view";
  };
  travelCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  travelApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  travelView: {
    dataType: HTMLElement;
    action: "view";
  };
  purchase: {
    dataType: HTMLElement;
    action: "view";
  };
  purchaseCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  purchaseApprove: {
    dataType: HTMLElement;
    action: "view";
  };
  purchaseView: {
    dataType: HTMLElement;
    action: "view";
  };
  payroll: {
    dataType: HTMLElement;
    action: "view";
  };
  report: {
    dataType: HTMLElement;
    action: "view";
  };
  reportIncident: {
    dataType: HTMLElement;
    action: "view";
  };
  tracking: {
    dataType: HTMLElement;
    action: "view";
  };
  assetTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  accountsTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  banksTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  expensesTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  liabilityTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  equityTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  incomeTracking: {
    dataType: HTMLElement;
    action: "view";
  };
  admin: {
    dataType: HTMLElement;
    action: "view";
  };
  role: {
    dataType: HTMLElement;
    action: "view";
  };
  department: {
    dataType: HTMLElement;
    action: "view";
  };
  workType: {
    dataType: HTMLElement;
    action: "view";
  };
  designation: {
    dataType: HTMLElement;
    action: "view";
  };
  employmentStatus: {
    dataType: Partial<Admin>;
    action: "view";
  };
  leaveType: {
    dataType: HTMLElement;
    action: "view";
  };
  benefits: {
    dataType: HTMLElement;
    action: "view";
  };
  expenseCategory: {
    dataType: HTMLElement;
    action: "view";
  };
  teams: {
    dataType: HTMLElement;
    action: "view";
  };
  forms: {
    dataType: HTMLElement;
    action: "view";
  };
  announcements: {
    dataType: HTMLElement;
    action: "view";
  };
  ipLogs: {
    dataType: HTMLElement;
    action: "view";
  };
  currency: {
    dataType: HTMLElement;
    action: "view";
  };
  exitReason: {
    dataType: HTMLElement;
    action: "view";
  };
  support: {
    dataType: HTMLElement;
    action: "view";
  };
  supportCreate: {
    dataType: HTMLElement;
    action: "view";
  };
  supportResolve: {
    dataType: HTMLElement;
    action: "view";
  };
  supportView: {
    dataType: HTMLElement;
    action: "view";
  };
};

const ROLES = {
  // Role based permissions
  admin: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    leaveView: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    billView: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    travelView: {
      view: true,
    },
    payroll: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: true,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    tracking: {
      view: true,
    },
    assetTracking: {
      view: true,
    },
    accountsTracking: {
      view: true,
    },
    banksTracking: {
      view: true,
    },
    expensesTracking: {
      view: true,
    },
    liabilityTracking: {
      view: true,
    },
    equityTracking: {
      view: true,
    },
    incomeTracking: {
      view: true,
    },
    admin: {
      view: true,
    },
    role: {
      view: true,
    },
    department: {
      view: true,
    },
    designation: {
      view: true,
    },
    employmentStatus: {
      view: true,
    },
    leaveType: {
      view: true,
    },
    benefits: {
      view: true,
    },
    expenseCategory: {
      view: true,
    },
    workType: {
      view: true,
    },
    teams: {
      view: true,
    },
    forms: {
      view: true,
    },
    announcements: {
      view: true,
    },
    ipLogs: {
      view: true,
    },
    currency: {
      view: true,
    },
    exitReason: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
    supportResolve: {
      view: true,
    },
    supportView: {
      view: true,
    },
  },
  employee: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    payroll: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: false,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
  },
  hr: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    leaveView: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    billView: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    travelView: {
      view: true,
    },
    payroll: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: true,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    tracking: {
      view: true,
    },
    assetTracking: {
      view: true,
    },
    expensesTracking: {
      view: true,
    },
    admin: {
      view: true,
    },

    teams: {
      view: true,
    },
    forms: {
      view: true,
    },
    announcements: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
    supportResolve: {
      view: true,
    },
    supportView: {
      view: true,
    },
  },
  accountant: {
    dashboard: {
      view: true,
    },
    employees: {
      view: true,
    },
    calendar: {
      view: true,
    },
    attendance: {
      view: true,
    },
    leave: {
      view: true,
    },
    leaveCreate: {
      view: true,
    },
    leaveApprove: {
      view: true,
    },
    bill: {
      view: true,
    },
    billCreate: {
      view: true,
    },
    billApprove: {
      view: true,
    },
    billView: {
      view: true,
    },
    travel: {
      view: true,
    },
    travelCreate: {
      view: true,
    },
    travelApprove: {
      view: true,
    },
    purchase: {
      view: true,
    },
    purchaseCreate: {
      view: true,
    },
    purchaseApprove: {
      view: true,
    },
    purchaseView: {
      view: true,
    },
    payroll: {
      view: true,
    },
    report: {
      view: true,
    },
    reportIncident: {
      view: true,
    },
    tracking: {
      view: true,
    },
    assetTracking: {
      view: true,
    },
    accountsTracking: {
      view: true,
    },
    banksTracking: {
      view: true,
    },
    expensesTracking: {
      view: true,
    },
    liabilityTracking: {
      view: true,
    },
    equityTracking: {
      view: true,
    },
    incomeTracking: {
      view: true,
    },
    support: {
      view: true,
    },
    supportCreate: {
      view: true,
    },
    supportResolve: {
      view: true,
    },
    supportView: {
      view: true,
    },
  },
} as const satisfies RolesWithPermissions;

export function hasPermission<Resource extends keyof Permissions>(
  user: Partial<Admin>,
  resource: Resource,
  action: Permissions[Resource]["action"],
  data?: Permissions[Resource]["dataType"]
): boolean {
  if (!user) {
    return false;
  }
  // Get the user's role
  const userRole = user.role as keyof typeof ROLES;

  // Check if the role exists in ROLES and has permissions for the resource and action
  const rolePermissions = (ROLES as RolesWithPermissions)[userRole]?.[
    resource
  ]?.[action];
  if (rolePermissions == null) return false; // If no permission is defined, deny by default
  if (typeof rolePermissions === "boolean") {
    return rolePermissions; // Return true/false directly if it's a boolean
  }

  // If permission is a function, evaluate it with user and data
  return data != null && rolePermissions(user, data);
}
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
