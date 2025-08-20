// "use client";

// import { useState, useEffect, use } from "react";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Plus, Search } from "lucide-react";
// import type { ColumnDef } from "@tanstack/react-table";
// import { Badge } from "@/components/ui/badge";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuLabel,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
// import { MoreHorizontal, Eye, Edit, Trash2 } from "lucide-react";
// import { ViewCategoryDialog } from "./ViewCategoryDialog";
// import { EditCategoryDialog } from "./EditCategoryDialog";
// import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
// import { AddCategoryDialog } from "./AddCategoryDialog";
// import { DataTable } from "@/components/ui/data-table";
// import { createCategory } from "../server/action/createCategory";
// import { toast } from "sonner";
// import { ICategoriesResponse, ICategory } from "../types/categoryType";
// import { deleteCategoryById } from "../server/action/deleteCategory";

// export default function CategoriesPage({
//   categoriesPromise,
// }: {
//   categoriesPromise: Promise<ICategoriesResponse>;
// }) {
//   const categoriesResponse = use(categoriesPromise);
//   const initialCategories = categoriesResponse.data || [];
//   const [categories, setCategories] = useState<ICategory[]>(initialCategories);
//   const [filteredCategories, setFilteredCategories] =
//     useState<ICategory[]>(initialCategories);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
//   const [viewCategory, setViewCategory] = useState<ICategory | null>(null);
//   const [editCategory, setEditCategory] = useState<ICategory | null>(null);
//   const [deleteCategory, setDeleteCategory] = useState<ICategory | null>(null);
//   const [deleteCategoryLoading, setDeleteCategoryLoading] = useState(false);

//   // Filter categories based on search term
//   useEffect(() => {
//     const filtered = categories.filter((category) =>
//       category.title.toLowerCase().includes(searchTerm.toLowerCase())
//     );
//     setFilteredCategories(filtered);
//   }, [searchTerm, categories]);

//   const handleAddCategory = async (newCategory: any) => {
//     const category = {
//       ...newCategory,
//     };
//     console.log("Adding category:", category);
//     const res = await createCategory(category);
//     if (!res.status) {
//       console.error("Failed to create category:", res);
//       return;
//     }
//     console.log("Category created successfully:", res.data);
//     toast.success("Category created successfully");
//     setCategories((prev) => [category, ...prev]);
//     setIsAddDialogOpen(false);
//   };

//   const handleDeleteCategory = async (categoryId: string) => {
//     setDeleteCategoryLoading(true);

//     const res = await deleteCategoryById(categoryId);

//     if (!res.status) {
//       console.error("Failed to delete category:", res);
//       toast.error("Failed to delete category");
//       setDeleteCategoryLoading(false);
//       return;
//     }

//     toast.success("Category deleted successfully");

//     // Remove from state
//     setCategories((prev) =>
//       prev.filter((category) => category._id !== categoryId)
//     );

//     setDeleteCategory(null); // close the modal
//     setDeleteCategoryLoading(false);
//   };

//   const columns: ColumnDef<ICategory>[] = [
//     {
//       accessorKey: "image_url",
//       header: "Image",
//       cell: ({ row }) => {
//         const imageUrl = row.getValue("image_url") as string;
//         return imageUrl ? (
//           <img
//             src={imageUrl || "/placeholder.svg"}
//             alt={row.original.title}
//             className="w-12 h-12 rounded-lg object-cover"
//           />
//         ) : (
//           <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
//             <span className="text-xs text-muted-foreground">No image</span>
//           </div>
//         );
//       },
//     },
//     {
//       accessorKey: "title",
//       header: "Title",
//       cell: ({ row }) => (
//         <div className="font-medium">{row.getValue("title")}</div>
//       ),
//     },
//     {
//       accessorKey: "slug",
//       header: "Slug",
//       cell: ({ row }) => (
//         <Badge variant="secondary" className="font-mono text-xs">
//           {row.getValue("slug")}
//         </Badge>
//       ),
//     },
//     {
//       accessorKey: "short_description",
//       header: "Short Description",
//       cell: ({ row }) => {
//         const description = row.getValue("short_description") as string;
//         return (
//           <div className="max-w-[300px] truncate text-sm text-muted-foreground">
//             {description || "No description"}
//           </div>
//         );
//       },
//     },
//     {
//       accessorKey: "createdAt",
//       header: "Created",
//       cell: ({ row }) => {
//         const date = new Date(row.getValue("createdAt"));
//         return (
//           <div className="text-sm text-muted-foreground">
//             {date.toLocaleDateString()}
//           </div>
//         );
//       },
//     },
//     {
//       id: "actions",
//       header: "Actions",
//       cell: ({ row }) => {
//         const category = row.original;
//         return (
//           <DropdownMenu>
//             <DropdownMenuTrigger asChild>
//               <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
//                 <span className="sr-only">Open menu</span>
//                 <MoreHorizontal className="h-4 w-4" />
//               </Button>
//             </DropdownMenuTrigger>
//             <DropdownMenuContent align="end">
//               <DropdownMenuLabel>Actions</DropdownMenuLabel>
//               <DropdownMenuSeparator />
//               <DropdownMenuItem
//                 onClick={() => setViewCategory(category)}
//                 className="cursor-pointer"
//               >
//                 <Eye className="mr-2 h-4 w-4" />
//                 View
//               </DropdownMenuItem>
//               <DropdownMenuItem
//                 onClick={() => setEditCategory(category)}
//                 className="cursor-pointer"
//               >
//                 <Edit className="mr-2 h-4 w-4" />
//                 Edit
//               </DropdownMenuItem>
//               <DropdownMenuSeparator />
//               <DropdownMenuItem
//                 onClick={() => setDeleteCategory(category)}
//                 className="text-destructive cursor-pointer"
//               >
//                 <Trash2 className="mr-2 h-4 w-4" />
//                 Delete
//               </DropdownMenuItem>
//             </DropdownMenuContent>
//           </DropdownMenu>
//         );
//       },
//     },
//   ];

//   return (
//     <div className="container mx-auto ">
//       <div className="space-y-6">
//         {/* Header */}
//         <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
//           <div>
//             <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
//             <p className="text-muted-foreground">
//               Manage your content categories and organize your content
//               effectively.
//             </p>
//           </div>
//           <Button
//             onClick={() => setIsAddDialogOpen(true)}
//             className="w-fit cursor-pointer"
//           >
//             <Plus className="mr-2 h-4 w-4" />
//             Add Category
//           </Button>
//         </div>

//         {/* Search and Table */}
//         <Card>
//           <CardHeader>
//             <div className="flex items-center space-x-2">
//               <Search className="h-4 w-4 text-muted-foreground" />
//               <Input
//                 placeholder="Search categories by title..."
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 className="max-w-sm"
//               />
//             </div>
//           </CardHeader>
//           <CardContent>
//             <DataTable columns={columns} data={filteredCategories} />
//           </CardContent>
//         </Card>
//       </div>

//       <AddCategoryDialog
//         open={isAddDialogOpen}
//         onOpenChange={setIsAddDialogOpen}
//         onSubmit={handleAddCategory}
//       />

//       <ViewCategoryDialog
//         category={viewCategory}
//         open={!!viewCategory}
//         onOpenChange={(open) => !open && setViewCategory(null)}
//       />

//       <EditCategoryDialog
//         category={editCategory}
//         open={!!editCategory}
//         onOpenChange={(open) => !open && setEditCategory(null)}
//         // onSubmit={handleEditCategory}
//       />

//       <DeleteConfirmDialog
//         category={deleteCategory}
//         open={!!deleteCategory}
//         onOpenChange={(open) => {
//           if (!open) {
//             setDeleteCategory(null);
//             setDeleteCategoryLoading(false);
//           }
//         }}
//         onConfirm={() =>
//           deleteCategory &&
//           deleteCategory._id &&
//           handleDeleteCategory(deleteCategory._id)
//         }
//         isLoading={deleteCategoryLoading}
//       />
//     </div>
//   );
// }

// "use client";

// import { useState, useEffect, Suspense, use } from "react";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Plus, Search } from "lucide-react";
// import type { ColumnDef } from "@tanstack/react-table";
// import { Badge } from "@/components/ui/badge";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuLabel,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
// import { MoreHorizontal, Eye, Edit, Trash2 } from "lucide-react";
// import { ViewCategoryDialog } from "./ViewCategoryDialog";
// import { EditCategoryDialog } from "./EditCategoryDialog";
// import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
// import { AddCategoryDialog } from "./AddCategoryDialog";
// import { DataTable } from "@/components/ui/data-table";
// import { createCategory } from "../server/action/createCategory";
// import { toast } from "sonner";
// import { ICategoriesResponse, ICategory } from "../types/categoryType";
// import { deleteCategoryById } from "../server/action/deleteCategory";
// import { Skeleton } from "@/components/ui/skeleton";

// interface CategoriesPageProps {
//   categoriesPromise: Promise<ICategoriesResponse>;
// }

// function CategoriesContent({ categoriesPromise }: CategoriesPageProps) {
//   const categoriesResponse = use(categoriesPromise);
//   const initialCategories = categoriesResponse.data.categories || [];
//   console.log("Initial Categories:", initialCategories);
//   const [categories, setCategories] = useState<ICategory[]>(initialCategories);
//   const [filteredCategories, setFilteredCategories] =
//     useState<ICategory[]>(initialCategories);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
//   const [viewCategory, setViewCategory] = useState<ICategory | null>(null);
//   const [editCategory, setEditCategory] = useState<ICategory | null>(null);
//   const [deleteCategory, setDeleteCategory] = useState<ICategory | null>(null);
//   const [deleteCategoryLoading, setDeleteCategoryLoading] = useState(false);

//   // Filter categories based on search term
//   useEffect(() => {
//     const filtered = categories?.filter((category) =>
//       category.title.toLowerCase().includes(searchTerm.toLowerCase())
//     );
//     setFilteredCategories(filtered);
//   }, [searchTerm, categories]);

//   const handleAddCategory = async (newCategory: any) => {
//     const category = {
//       ...newCategory,
//     };
//     console.log("Adding category:", category);
//     const res = await createCategory(category);
//     if (!res.status) {
//       console.error("Failed to create category:", res);
//       return;
//     }
//     console.log("Category created successfully:", res.data);
//     toast.success("Category created successfully");
//     setCategories((prev) => [category, ...prev]);
//     setIsAddDialogOpen(false);
//   };

//   const handleDeleteCategory = async (categoryId: string) => {
//     setDeleteCategoryLoading(true);

//     const res = await deleteCategoryById(categoryId);

//     if (!res.status) {
//       console.error("Failed to delete category:", res);
//       toast.error("Failed to delete category");
//       setDeleteCategoryLoading(false);
//       return;
//     }

//     toast.success("Category deleted successfully");

//     // Remove from state
//     setCategories((prev) =>
//       prev.filter((category) => category._id !== categoryId)
//     );

//     setDeleteCategory(null); // close the modal
//     setDeleteCategoryLoading(false);
//   };

//   const columns: ColumnDef<ICategory>[] = [
//     {
//       accessorKey: "image_url",
//       header: "Image",
//       cell: ({ row }) => {
//         const imageUrl = row.getValue("image_url") as string;
//         return imageUrl ? (
//           <img
//             src={imageUrl || "/placeholder.svg"}
//             alt={row.original.title}
//             className="w-12 h-12 rounded-lg object-cover"
//           />
//         ) : (
//           <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
//             <span className="text-xs text-muted-foreground">No image</span>
//           </div>
//         );
//       },
//     },
//     {
//       accessorKey: "title",
//       header: "Title",
//       cell: ({ row }) => (
//         <div className="font-medium">{row.getValue("title")}</div>
//       ),
//     },
//     {
//       accessorKey: "slug",
//       header: "Slug",
//       cell: ({ row }) => (
//         <Badge variant="secondary" className="font-mono text-xs">
//           {row.getValue("slug")}
//         </Badge>
//       ),
//     },
//     {
//       accessorKey: "short_description",
//       header: "Short Description",
//       cell: ({ row }) => {
//         const description = row.getValue("short_description") as string;
//         return (
//           <div className="max-w-[300px] truncate text-sm text-muted-foreground">
//             {description || "No description"}
//           </div>
//         );
//       },
//     },
//     {
//       accessorKey: "createdAt",
//       header: "Created",
//       cell: ({ row }) => {
//         const date = new Date(row.getValue("createdAt"));
//         return (
//           <div className="text-sm text-muted-foreground">
//             {date.toLocaleDateString()}
//           </div>
//         );
//       },
//     },
//     {
//       id: "actions",
//       header: "Actions",
//       cell: ({ row }) => {
//         const category = row.original;
//         return (
//           <DropdownMenu>
//             <DropdownMenuTrigger asChild>
//               <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
//                 <span className="sr-only">Open menu</span>
//                 <MoreHorizontal className="h-4 w-4" />
//               </Button>
//             </DropdownMenuTrigger>
//             <DropdownMenuContent align="end">
//               <DropdownMenuLabel>Actions</DropdownMenuLabel>
//               <DropdownMenuSeparator />
//               <DropdownMenuItem
//                 onClick={() => setViewCategory(category)}
//                 className="cursor-pointer"
//               >
//                 <Eye className="mr-2 h-4 w-4" />
//                 View
//               </DropdownMenuItem>
//               <DropdownMenuItem
//                 onClick={() => setEditCategory(category)}
//                 className="cursor-pointer"
//               >
//                 <Edit className="mr-2 h-4 w-4" />
//                 Edit
//               </DropdownMenuItem>
//               <DropdownMenuSeparator />
//               <DropdownMenuItem
//                 onClick={() => setDeleteCategory(category)}
//                 className="text-destructive cursor-pointer"
//               >
//                 <Trash2 className="mr-2 h-4 w-4" />
//                 Delete
//               </DropdownMenuItem>
//             </DropdownMenuContent>
//           </DropdownMenu>
//         );
//       },
//     },
//   ];

//   return (
//     <div className="container mx-auto ">
//       <div className="space-y-6">
//         {/* Header */}
//         <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
//           <div>
//             <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
//             <p className="text-muted-foreground">
//               Manage your content categories and organize your content
//               effectively.
//             </p>
//           </div>
//           <Button
//             onClick={() => setIsAddDialogOpen(true)}
//             className="w-fit cursor-pointer"
//           >
//             <Plus className="mr-2 h-4 w-4" />
//             Add Category
//           </Button>
//         </div>

//         {/* Search and Table */}
//         <Card>
//           <CardHeader>
//             <div className="flex items-center space-x-2">
//               <Search className="h-4 w-4 text-muted-foreground" />
//               <Input
//                 placeholder="Search categories by title..."
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 className="max-w-sm"
//               />
//             </div>
//           </CardHeader>
//           <CardContent>
//             <DataTable columns={columns} data={filteredCategories} />
//           </CardContent>
//         </Card>
//       </div>

//       <AddCategoryDialog
//         open={isAddDialogOpen}
//         onOpenChange={setIsAddDialogOpen}
//         onSubmit={handleAddCategory}
//       />

//       <ViewCategoryDialog
//         category={viewCategory}
//         open={!!viewCategory}
//         onOpenChange={(open) => !open && setViewCategory(null)}
//       />

//       <EditCategoryDialog
//         category={editCategory}
//         open={!!editCategory}
//         onOpenChange={(open) => !open && setEditCategory(null)}
//       />

//       <DeleteConfirmDialog
//         category={deleteCategory}
//         open={!!deleteCategory}
//         onOpenChange={(open) => {
//           if (!open) {
//             setDeleteCategory(null);
//             setDeleteCategoryLoading(false);
//           }
//         }}
//         onConfirm={() =>
//           deleteCategory &&
//           deleteCategory._id &&
//           handleDeleteCategory(deleteCategory._id)
//         }
//         isLoading={deleteCategoryLoading}
//       />
//     </div>
//   );
// }

// function CategoriesSkeleton() {
//   return (
//     <div className="container mx-auto">
//       <div className="space-y-6">
//         {/* Header Skeleton */}
//         <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
//           <div>
//             <Skeleton className="h-9 w-48 mb-2" />
//             <Skeleton className="h-5 w-64" />
//           </div>
//           <Skeleton className="h-10 w-32" />
//         </div>

//         {/* Search and Table Skeleton */}
//         <Card>
//           <CardHeader>
//             <div className="flex items-center space-x-2">
//               <Skeleton className="h-4 w-4" />
//               <Skeleton className="h-10 w-64" />
//             </div>
//           </CardHeader>
//           <CardContent>
//             <div className="space-y-4">
//               {/* Table Header Skeleton */}
//               <div className="grid grid-cols-6 gap-4">
//                 <Skeleton className="h-6 w-20" />
//                 <Skeleton className="h-6 w-32" />
//                 <Skeleton className="h-6 w-24" />
//                 <Skeleton className="h-6 w-48" />
//                 <Skeleton className="h-6 w-24" />
//                 <Skeleton className="h-6 w-20" />
//               </div>
//               {/* Table Rows Skeleton */}
//               {[...Array(5)].map((_, index) => (
//                 <div key={index} className="grid grid-cols-6 gap-4 py-2">
//                   <Skeleton className="h-12 w-12 rounded-lg" />
//                   <Skeleton className="h-6 w-32" />
//                   <Skeleton className="h-6 w-24" />
//                   <Skeleton className="h-6 w-48" />
//                   <Skeleton className="h-6 w-24" />
//                   <Skeleton className="h-6 w-8" />
//                 </div>
//               ))}
//             </div>
//           </CardContent>
//         </Card>
//       </div>
//     </div>
//   );
// }

// export default function CategoriesPage({
//   categoriesPromise,
// }: CategoriesPageProps) {
//   return (
//     <Suspense fallback={<CategoriesSkeleton />}>
//       <CategoriesContent categoriesPromise={categoriesPromise} />
//     </Suspense>
//   );
// }

"use client";

import { useState, Suspense, use } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ViewCategoryDialog } from "./ViewCategoryDialog";
import { EditCategoryDialog } from "./EditCategoryDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { AddCategoryDialog } from "./AddCategoryDialog";
import { DataTable } from "@/components/ui/data-table";
import { toast } from "sonner";
import { ICategoriesResponse, ICategory } from "../types/categoryType";
import { Skeleton } from "@/components/ui/skeleton";
import style from "../styles/categoryTable.module.css";

interface CategoriesPageProps {
  categoriesPromise: Promise<ICategoriesResponse>;
}

function CategoriesContent({ categoriesPromise }: CategoriesPageProps) {
  const categoriesResponse = use(categoriesPromise);
  const categories = categoriesResponse.data.categories || [];

  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [viewCategory, setViewCategory] = useState<ICategory | null>(null);
  const [editCategory, setEditCategory] = useState<ICategory | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<ICategory | null>(null);
  const [deleteCategoryLoading, setDeleteCategoryLoading] = useState(false);

  // client-side filter only
  const filteredCategories = categories.filter((category) =>
    category.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns: ColumnDef<ICategory>[] = [
    {
      accessorKey: "image_url",
      header: "Image",
      cell: ({ row }) => {
        const imageUrl = row.getValue("image_url") as string;
        return imageUrl ? (
          <img
            src={imageUrl}
            alt={row.original.title}
            className="w-12 h-12 rounded-lg object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
            <span className="text-xs text-muted-foreground">No image</span>
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Title
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue("title")}</div>
      ),
    },
    {
      accessorKey: "slug",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Slug
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => (
        <Badge variant="secondary" className="font-mono text-xs">
          {row.getValue("slug")}
        </Badge>
      ),
    },
    {
      accessorKey: "short_description",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Short Description
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const description = row.getValue("short_description") as string;
        return (
          <div className="max-w-[300px] truncate text-sm text-muted-foreground">
            {description || "No description"}
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="cursor-pointer hover:bg-muted !p-0"
          >
            Created
            {column.getIsSorted() === "desc" ? (
              <ArrowDown className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUp className="ml-2 h-4 w-4" />
            ) : (
              <ArrowUpDown className="ml-2 h-4 w-4 opacity-50" />
            )}
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"));
        return (
          <div className="text-sm text-muted-foreground">
            {date.toLocaleDateString()}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const category = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setViewCategory(category)}
                className="cursor-pointer"
              >
                <Eye className="mr-2 h-4 w-4" />
                View
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setEditCategory(category)}
                className="cursor-pointer"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteCategory(category)}
                className="text-destructive cursor-pointer"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="container mx-auto ">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
            <p className="text-muted-foreground">
              Manage your content categories and organize your content
              effectively.
            </p>
          </div>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="w-fit cursor-pointer"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </div>

        {/* Search and Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories by title..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
          </CardHeader>
          <CardContent>
            <DataTable columns={columns} data={filteredCategories} />
          </CardContent>
        </Card>
      </div>

      <AddCategoryDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        // onSubmit={handleAddCategory}
      />

      <ViewCategoryDialog
        category={viewCategory}
        open={!!viewCategory}
        onOpenChange={(open) => !open && setViewCategory(null)}
      />

      <EditCategoryDialog
        category={editCategory}
        open={!!editCategory}
        onOpenChange={(open) => !open && setEditCategory(null)}
      />

      <DeleteConfirmDialog
        category={deleteCategory}
        open={!!deleteCategory}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteCategory(null);
            setDeleteCategoryLoading(false);
          }
        }}
        onConfirm={() => {
          toast.info("Deleting…");
          setDeleteCategoryLoading(true);
          // You can still call your delete action here,
          // but router.refresh() will reload fresh categories.
        }}
        isLoading={deleteCategoryLoading}
      />
    </div>
  );
}

function CategoriesSkeleton() {
  return (
    <div className="container mx-auto">
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Skeleton className="h-9 w-48 mb-2" />
            <Skeleton className="h-5 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        {/* Search and Table Skeleton */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-10 w-64" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-6 gap-4">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
              {[...Array(5)].map((_, index) => (
                <div key={index} className="grid grid-cols-6 gap-4 py-2">
                  <Skeleton className="h-12 w-12 rounded-lg" />
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-8" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function CategoriesPage({
  categoriesPromise,
}: CategoriesPageProps) {
  return (
    <Suspense fallback={<CategoriesSkeleton />}>
      <CategoriesContent categoriesPromise={categoriesPromise} />
    </Suspense>
  );
}
