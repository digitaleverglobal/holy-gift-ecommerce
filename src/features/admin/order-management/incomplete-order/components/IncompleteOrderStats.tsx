"use client";

import React, { useMemo } from "react";
import { IIncompleteOrderDoc } from "../utils/interface";
import {
  ShoppingCart,
  Banknote,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Phone,
  Globe,
} from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

const StatCard = ({
  title,
  value,
  subtitle,
  icon,
  color,
  bgColor,
}: StatCardProps) => (
  <div
    className={`rounded-lg border p-4 ${bgColor} transition-all hover:shadow-md`}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className={`text-2xl font-bold ${color} mt-1`}>{value}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-full ${color} bg-opacity-20`}>{icon}</div>
    </div>
  </div>
);

interface StatRowProps {
  title: string;
  count: number;
  percentage: string;
  color: string;
}

const StatRow = ({ title, count, percentage, color }: StatRowProps) => (
  <div className="flex items-center justify-between text-sm">
    <span className="text-gray-600">{title}</span>
    <div className="flex items-center gap-2">
      <span className={`font-semibold ${color}`}>{count}</span>
      <span className="text-gray-400 text-xs">({percentage}%)</span>
    </div>
  </div>
);

interface ServerStats {
  total: number;
  totalRevenue: number;
  unassigned: number;
  newToday: number;
  duplicateIP: number;
  duplicatePhone: number;
  withNotes: number;
  statusBreakdown: {
    new?: number;
    pending?: number;
    contacted?: number;
    confirm?: number;
    reject?: number;
    delete?: number;
  };
}

const IncompleteOrderStats = ({
  data,
  serverStats,
}: {
  data: IIncompleteOrderDoc[];
  serverStats?: ServerStats;
}) => {
  const stats = useMemo(() => {
    // If server stats are provided, use them; otherwise calculate client-side
    if (serverStats) {
      return {
        total: serverStats.total,
        totalRevenue: serverStats.totalRevenue,
        statusCounts: serverStats.statusBreakdown || {},
        duplicateIP: serverStats.duplicateIP,
        duplicatePhone: serverStats.duplicatePhone,
        duplicateBoth: 0,
        unassigned: serverStats.unassigned,
        newToday: serverStats.newToday,
        withNotes: serverStats.withNotes,
        sourceCounts: {},
      };
    }

    // Client-side calculation (fallback)
    const total = data.length;

    // Calculate total potential revenue
    const totalRevenue = data.reduce((sum, order) => {
      return sum + (order.unit_price || 0) * (order.quantity || 0);
    }, 0);

    // Count by status
    const statusCounts = data.reduce(
      (acc, order) => {
        const status = order.status || "unknown";
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Duplicate orders
    const duplicateIP = data.filter((order) => order.duplicate_ip).length;
    const duplicatePhone = data.filter((order) => order.duplicate_phone).length;
    const duplicateBoth = data.filter(
      (order) => order.duplicate_ip && order.duplicate_phone,
    ).length;

    // Unassigned orders
    const unassigned = data.filter((order) => !order.assign_to).length;

    // New orders today
    const today = new Date().toDateString();
    const newToday = data.filter(
      (order) => new Date(order.createdAt).toDateString() === today,
    ).length;

    // Orders with notes
    const withNotes = data.filter(
      (order) => order.notes && order.notes.length > 0,
    ).length;

    // Orders by source
    const sourceCounts = data.reduce(
      (acc, order) => {
        const source = order.order_source || "Unknown";
        acc[source] = (acc[source] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      total,
      totalRevenue,
      statusCounts,
      duplicateIP,
      duplicatePhone,
      duplicateBoth,
      unassigned,
      newToday,
      withNotes,
      sourceCounts,
    };
  }, [data, serverStats]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Total Orders */}
      <StatCard
        title="Total Orders"
        value={stats.total}
        subtitle="Based on current filters"
        icon={<ShoppingCart className="h-6 w-6" />}
        color="text-blue-600"
        bgColor="bg-blue-50 border-blue-200"
      />

      {/* Total Potential Revenue */}
      <StatCard
        title="Potential Revenue"
        value={`৳${stats.totalRevenue.toLocaleString()}`}
        subtitle="Sum of all order values"
        icon={<Banknote className="h-6 w-6" />}
        color="text-green-600"
        bgColor="bg-green-50 border-green-200"
      />

      {/* Unassigned Orders */}
      <StatCard
        title="Unassigned Orders"
        value={stats.unassigned}
        subtitle={`${stats.total > 0 ? ((stats.unassigned / stats.total) * 100).toFixed(0) : 0}% of total`}
        icon={<Users className="h-6 w-6" />}
        color="text-amber-600"
        bgColor="bg-amber-50 border-amber-200"
      />

      {/* New Today */}
      <StatCard
        title="New Today"
        value={stats.newToday}
        subtitle="Orders created today"
        icon={<Clock className="h-6 w-6" />}
        color="text-purple-600"
        bgColor="bg-purple-50 border-purple-200"
      />
    </div>
  );
};

export default IncompleteOrderStats;
