export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  href?: string;
  children?: MenuItem[];
  permission?: string | string[];
  badge?: string | number;
  isActive?: boolean;
  superAdminOnly?: boolean;
}

export interface SidebarProps {
  menuItems: MenuItem[];
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export interface MenuItemProps {
  item: MenuItem;
  level?: number;
  isCollapsed?: boolean;
  expandedItems: Set<string>;
  onToggleExpand: (id: string) => void;
  onItemClick?: (item: MenuItem) => void;
}
