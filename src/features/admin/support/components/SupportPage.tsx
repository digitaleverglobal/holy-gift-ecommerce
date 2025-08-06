"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  TicketIcon,
  FolderOpen,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";
import supportCategoriesData from "../data/support-categories.json";
import supportTicketsData from "../data/support-tickets.json";
import { AddSupportTicketDialog } from "./AddSupportTicketDialog";
import { SupportTicketsDataTable } from "./SupportTicketsDataTable";
import { AddSupportCategoryDialog } from "./AddSupportCategoryDialog";
import { SupportCategoriesDataTable } from "./SupportCategoriesDataTable";

type SupportCategory = {
  _id: string;
  category_name: string;
  description: string;
  status: "active" | "inactive";
};

type SupportTicket = {
  _id: string;
  ticket_number: string;
  support_category: string;
  subject: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments: string[];
  status: "pending" | "inprogress" | "resolved" | "closed";
  priority: "low" | "medium" | "high";
  created_by: string;
  assign_by: string | null;
  assign_to: string | null;
  completed_by: string | null;
  created_at: string;
  updated_at: string;
};

export default function SupportPage() {
  const [categories, setCategories] = useState<SupportCategory[]>(
    supportCategoriesData.map((cat) => ({
      ...cat,
      status: cat.status === "active" ? "active" : "inactive",
    }))
  );
  const [tickets, setTickets] = useState<SupportTicket[]>(
    supportTicketsData.map((ticket) => ({
      ...ticket,
      status:
        ticket.status === "pending"
          ? "pending"
          : ticket.status === "inprogress"
          ? "inprogress"
          : ticket.status === "resolved"
          ? "resolved"
          : "closed",
      priority:
        ticket.priority === "low"
          ? "low"
          : ticket.priority === "medium"
          ? "medium"
          : "high",
    }))
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Filter tickets based on search and filters
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch =
        ticket.customer_number
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        ticket.customer_name
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        ticket.customer_email
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        ticket.ticket_number.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        categoryFilter === "all" || ticket.support_category === categoryFilter;
      const matchesStatus =
        statusFilter === "all" || ticket.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || ticket.priority === priorityFilter;

      return (
        matchesSearch && matchesCategory && matchesStatus && matchesPriority
      );
    });
  }, [tickets, searchQuery, categoryFilter, statusFilter, priorityFilter]);

  // Statistics
  const stats = useMemo(() => {
    const totalTickets = tickets.length;
    const pendingTickets = tickets.filter((t) => t.status === "pending").length;
    const inProgressTickets = tickets.filter(
      (t) => t.status === "inprogress"
    ).length;
    const resolvedTickets = tickets.filter(
      (t) => t.status === "resolved"
    ).length;
    const closedTickets = tickets.filter((t) => t.status === "closed").length;
    const activeCategories = categories.filter(
      (c) => c.status === "active"
    ).length;

    return {
      totalTickets,
      pendingTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      activeCategories,
    };
  }, [tickets, categories]);

  const handleAddCategory = (newCategory: Omit<SupportCategory, "_id">) => {
    const category: SupportCategory = {
      _id: `cat_${Date.now()}`,
      ...newCategory,
    };
    setCategories([...categories, category]);
  };

  const handleEditCategory = (
    id: string,
    updatedCategory: Omit<SupportCategory, "_id">
  ) => {
    setCategories(
      categories.map((cat) =>
        cat._id === id ? { ...cat, ...updatedCategory } : cat
      )
    );
  };

  const handleDeleteCategory = (id: string) => {
    setCategories(categories.filter((cat) => cat._id !== id));
  };

  const handleAddTicket = (
    newTicket: Omit<
      SupportTicket,
      "_id" | "ticket_number" | "created_at" | "updated_at"
    >
  ) => {
    const ticketNumber = `TKT-${new Date().getFullYear()}-${String(
      tickets.length + 1
    ).padStart(3, "0")}`;
    const now = new Date().toISOString();

    const ticket: SupportTicket = {
      _id: `ticket_${Date.now()}`,
      ticket_number: ticketNumber,
      created_at: now,
      updated_at: now,
      ...newTicket,
    };
    setTickets([ticket, ...tickets]);
  };

  const handleEditTicket = (
    id: string,
    updatedTicket: Partial<SupportTicket>
  ) => {
    setTickets(
      tickets.map((ticket) =>
        ticket._id === id
          ? {
              ...ticket,
              ...updatedTicket,
              updated_at: new Date().toISOString(),
            }
          : ticket
      )
    );
  };

  const handleDeleteTicket = (id: string) => {
    setTickets(tickets.filter((ticket) => ticket._id !== id));
  };

  return (
    <div className="container mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Support Management
          </h1>
          <p className="text-muted-foreground">
            Manage support categories and handle customer support tickets
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card className="bg-emerald-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
            <TicketIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTickets}</div>
          </CardContent>
        </Card>
        <Card className="bg-yellow-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {stats.pendingTickets}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <AlertCircle className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {stats.inProgressTickets}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-green-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {stats.resolvedTickets}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gray-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Closed</CardTitle>
            <XCircle className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">
              {stats.closedTickets}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-purple-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeCategories}</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="tickets" className="space-y-4">
        <TabsList>
          <TabsTrigger
            value="tickets"
            className="transition-all duration-300 cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-white"
          >
            Support Tickets
          </TabsTrigger>
          <TabsTrigger
            value="categories"
            className="transition-all duration-300 cursor-pointer data-[state=active]:bg-primary data-[state=active]:text-white"
          >
            Categories
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tickets" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>Support Tickets</CardTitle>
                  <CardDescription>
                    Manage and track customer support tickets
                  </CardDescription>
                </div>
                <AddSupportTicketDialog
                  categories={categories.filter((c) => c.status === "active")}
                  onAdd={handleAddTicket}
                >
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Ticket
                  </Button>
                </AddSupportTicketDialog>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search and Filters */}
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by customer mobile, name, email, or ticket number..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 border border-input bg-background rounded-md text-sm cursor-pointer"
                  >
                    <option value="all">All Categories</option>
                    {categories
                      .filter((c) => c.status === "active")
                      .map((category) => (
                        <option key={category._id} value={category._id}>
                          {category.category_name}
                        </option>
                      ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-input bg-background rounded-md text-sm cursor-pointer"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="inprogress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="px-3 py-2 border border-input bg-background rounded-md text-sm cursor-pointer"
                  >
                    <option value="all">All Priority</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <SupportTicketsDataTable
                data={filteredTickets}
                categories={categories}
                onEdit={handleEditTicket}
                onDelete={handleDeleteTicket}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle>Support Categories</CardTitle>
                  <CardDescription>
                    Manage support ticket categories
                  </CardDescription>
                </div>
                <AddSupportCategoryDialog onAdd={handleAddCategory}>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Category
                  </Button>
                </AddSupportCategoryDialog>
              </div>
            </CardHeader>
            <CardContent>
              <SupportCategoriesDataTable
                data={categories}
                onEdit={handleEditCategory}
                onDelete={handleDeleteCategory}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
