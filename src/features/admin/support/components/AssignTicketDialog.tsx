"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Loader2, Search, User } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  assignSupportTicket,
  getAdminsForAssignTicket,
} from "../lib/api/support-tickets";
import { toast } from "sonner";
import { SupportTicket } from "../types/supportType";

// Validation schema
const assignTicketValidationSchema = z.object({
  assign_to: z.string().min(1, "Please select a user to assign"),
});

type AssignTicketInput = z.infer<typeof assignTicketValidationSchema>;

interface AssignTicketDialogProps {
  ticket: SupportTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AssignTicketDialog({
  ticket,
  open,
  onOpenChange,
  onSuccess,
}: AssignTicketDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allAdmins, setAllAdmins] = useState<any[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Fetch admins when component mounts
  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const response = await getAdminsForAssignTicket();
        const users = response.data.users || [];
        setAllAdmins(users);
        setFilteredAdmins(users);
      } catch (error) {
        console.error("Failed to fetch admins:", error);
        toast.error("Failed to load admin users");
      }
    };
    fetchAdmins();
  }, []);

  // Handle search input
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const lowerQuery = query.toLowerCase();
    if (query.length > 0) {
      const filtered = allAdmins.filter(
        (user) =>
          (user.name && user.name.toLowerCase().includes(lowerQuery)) ||
          user.email.toLowerCase().includes(lowerQuery)
      );
      setFilteredAdmins(filtered);
    } else {
      setFilteredAdmins(allAdmins);
    }
  };

  // Handle user selection
  const handleUserSelect = (userId: string) => {
    const user = allAdmins.find((u) => u._id === userId);
    if (user) {
      setSelectedUser(user);
      form.setValue("assign_to", user._id);
      setIsSearchOpen(false);
    }
  };

  const form = useForm<AssignTicketInput>({
    resolver: zodResolver(assignTicketValidationSchema),
    defaultValues: {
      assign_to: "",
    },
  });

  const handleSubmit = async (data: AssignTicketInput) => {
    if (!ticket) return;

    setIsSubmitting(true);
    try {
      await assignSupportTicket(ticket.id, { assign_to: data.assign_to });
      form.reset();
      setSelectedUser(null);
      setSearchQuery("");
      setFilteredAdmins(allAdmins);
      onSuccess();
    } catch (error: any) {
      toast.error(
        error.response?.data?.error.message || "Failed to assign support ticket"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      form.reset();
      setSelectedUser(null);
      setSearchQuery("");
      setFilteredAdmins(allAdmins);
    }
    onOpenChange(newOpen);
  };

  if (!ticket) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Ticket</DialogTitle>
          <DialogDescription>
            Assign ticket #{ticket.ticket_number} to a team member.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="assign_to"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign To *</FormLabel>
                  <FormControl>
                    <Popover open={isSearchOpen} onOpenChange={setIsSearchOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={isSearchOpen}
                          className="w-full justify-between"
                        >
                          {selectedUser ? (
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4" />
                              <span>
                                {selectedUser.name || selectedUser.email}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {selectedUser.role}
                              </Badge>
                            </div>
                          ) : (
                            "Search and select user..."
                          )}
                          <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-full p-0 min-w-[var(--radix-popover-trigger-width)]"
                        align="start"
                        side="bottom"
                        sideOffset={4}
                        onWheel={(e) => e.stopPropagation()}
                      >
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Search users..."
                            value={searchQuery}
                            onValueChange={handleSearch}
                          />
                          <CommandList className="max-h-[300px] overflow-y-auto">
                            <CommandEmpty>No users found.</CommandEmpty>
                            <CommandGroup>
                              {filteredAdmins.map((user) => (
                                <CommandItem
                                  key={user._id}
                                  value={user._id}
                                  onSelect={() => handleUserSelect(user._id)}
                                >
                                  <div className="flex items-center gap-2 w-full">
                                    <User className="h-4 w-4" />
                                    <div className="flex-1">
                                      <div className="font-medium">
                                        {user.name || user.email}
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        {user.email}
                                      </div>
                                    </div>
                                    <Badge
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {user.role}
                                    </Badge>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Assigning..." : "Assign Ticket"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
