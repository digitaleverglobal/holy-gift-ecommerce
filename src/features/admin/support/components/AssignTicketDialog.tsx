"use client";

import { useState } from "react";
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

import { Input } from "@/components/ui/input";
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
  mockUsers,
  searchUsers,
  SupportTicket,
} from "../lib/api/support-tickets";
import { toast } from "sonner";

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
  const [searchResults, setSearchResults] = useState(mockUsers);
  const [selectedUser, setSelectedUser] = useState<
    (typeof mockUsers)[0] | null
  >(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const form = useForm<AssignTicketInput>({
    resolver: zodResolver(assignTicketValidationSchema),
    defaultValues: {
      assign_to: "",
    },
  });

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length > 0) {
      try {
        const results = await searchUsers(query);
        setSearchResults(results);
      } catch (error) {
        console.error("Search error:", error);
      }
    } else {
      setSearchResults(mockUsers);
    }
  };

  const handleUserSelect = (user: (typeof mockUsers)[0]) => {
    setSelectedUser(user);
    form.setValue("assign_to", user._id);
    setIsSearchOpen(false);
  };

  const handleSubmit = async (data: AssignTicketInput) => {
    if (!ticket) return;

    setIsSubmitting(true);
    try {
      await assignSupportTicket(ticket.id, { assign_to: data.assign_to });
      form.reset();
      setSelectedUser(null);
      onSuccess();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Failed to assign support ticket"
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
      setSearchResults(mockUsers);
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
                              <span>{selectedUser.name}</span>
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
                      <PopoverContent className="w-full p-0">
                        <Command>
                          <CommandInput
                            placeholder="Search users..."
                            value={searchQuery}
                            onValueChange={handleSearch}
                          />
                          <CommandList>
                            <CommandEmpty>No users found.</CommandEmpty>
                            <CommandGroup>
                              {searchResults.map((user) => (
                                <CommandItem
                                  key={user._id}
                                  value={user._id}
                                  onSelect={() => handleUserSelect(user)}
                                >
                                  <div className="flex items-center gap-2 w-full">
                                    <User className="h-4 w-4" />
                                    <div className="flex-1">
                                      <div className="font-medium">
                                        {user.name}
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
