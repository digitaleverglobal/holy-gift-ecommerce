"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Package, TrendingUp, ToggleLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { AddBrandDialog } from "./AddBrandDialog";
import { ViewBrandDialog } from "./ViewBrandDialog";
import { EditBrandDialog } from "./EditBrandDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { BrandDataTable } from "./BrandDataTable";
import { toast } from "sonner";
import {
	Brand,
	deleteBrand,
	getBrands,
	getBrandsSummary,
	updateBrand,
} from "../lib/api/brandService";
import { useDebounce } from "@/hook/useDebounce";
import { PageHeaderSkeleton } from "../../expenses/expense/components/skeletons/PageHeaderSkeleton";
import { StatsCardsSkeleton } from "../../expenses/expense/components/skeletons/StatsCardsSkeleton";
import { DataTableSkeleton } from "../../expenses/expense/components/skeletons/DataTableSkeleton";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";

const filterSchema = z.object({
	search: z.string(),
	status: z.enum(["all", "active", "inactive"]),
});

type FilterFormValues = z.infer<typeof filterSchema>;

export default function BrandsPage() {
	const [brands, setBrands] = useState<Brand[]>([]);
	const [loading, setLoading] = useState(true);
	const [filterLoading, setFilterLoading] = useState(false);
	const [summaryData, setSummaryData] = useState({
		total_brands: 0,
		active_brands: 0,
		inactive_brands: 0,
		recent_brands: 0,
	});

	// Dialog states
	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [viewBrand, setViewBrand] = useState<Brand | null>(null);
	const [editBrand, setEditBrand] = useState<Brand | null>(null);
	const [deleteBrandItem, setDeleteBrandItem] = useState<Brand | null>(null);

	const form = useForm<FilterFormValues>({
		resolver: zodResolver(filterSchema),
		defaultValues: { search: "", status: "all" },
		mode: "onChange",
	});

	const searchValue = form.watch("search");
	const statusValue = form.watch("status");
	const debouncedSearchTerm = useDebounce(searchValue ?? "", 300);

	// Client-side filtering
	const filteredBrands = useMemo(() => {
		if (!debouncedSearchTerm && statusValue === "all") return brands;
		
		return brands.filter((brand) => {
			const matchesSearch = !debouncedSearchTerm ||
				brand.title.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
				(brand.description && brand.description.toLowerCase().includes(debouncedSearchTerm.toLowerCase()));
			
			const matchesStatus = statusValue === "all" || brand.status === statusValue;
			return matchesSearch && matchesStatus;
		});
	}, [brands, debouncedSearchTerm, statusValue]);

	useEffect(() => {
		fetchInitialData();
	}, []);

	const fetchInitialData = async () => {
		try {
			setLoading(true);
			await Promise.all([fetchBrandsFromAPI(), fetchSummary()]);
		} catch (error) {
			console.error("Error fetching initial data:", error);
			toast.error("Failed to load data");
		} finally {
			setLoading(false);
		}
	};

	const fetchBrandsFromAPI = useCallback(async (opts?: { search?: string; status?: "active" | "inactive" }) => {
		try {
			setFilterLoading(true);
			const params: Parameters<typeof getBrands>[0] = {
				page: 1,
				limit: 100,
				sort: "created_at",
				order: "desc",
			};
			if (opts?.search) params.search = opts.search;
			if (opts?.status) params.status = opts.status;
			
			const response = await getBrands(params);
			setBrands(response.data.brands);
		} catch (error) {
			console.error("Error fetching brands:", error);
			toast.error("Failed to fetch brands");
		} finally {
			setFilterLoading(false);
		}
	}, []);

	const fetchSummary = useCallback(async () => {
		try {
			const response = await getBrandsSummary();
			setSummaryData(response.data);
		} catch (error) {
			console.error("Error fetching summary:", error);
			toast.error("Failed to fetch summary data");
		}
	}, []);

	const refreshData = useCallback(async () => {
		const { search, status } = form.getValues();
		await Promise.all([
			fetchBrandsFromAPI({
				search: search || undefined,
				status: status !== "all" ? (status as "active" | "inactive") : undefined,
			}),
			fetchSummary(),
		]);
	}, [fetchBrandsFromAPI, fetchSummary, form]);

	const handleAddBrand = useCallback(async () => {
		await refreshData();
		setIsAddDialogOpen(false);
		toast.success("Brand created successfully");
	}, [refreshData]);

	const handleEditBrand = useCallback(async () => {
		await refreshData();
		setEditBrand(null);
		toast.success("Brand updated successfully");
	}, [refreshData]);

	const handleDeleteBrand = useCallback(async (brandId: string) => {
		try {
			await deleteBrand(brandId);
			await refreshData();
			setDeleteBrandItem(null);
			toast.success("Brand deleted successfully");
		} catch (error) {
			console.error("Error deleting brand:", error);
			toast.error("Failed to delete brand");
		}
	}, [refreshData]);

	const handleToggleStatus = useCallback(async (brand: Brand) => {
		const originalBrands = [...brands];
		const newStatus = brand.status === "active" ? "inactive" : "active";
		
		// Optimistic update
		setBrands((prev) => prev.map((b) => (b._id === brand._id ? { ...b, status: newStatus } : b)));
		
		try {
			await updateBrand(brand._id, { status: newStatus });
			await fetchSummary();
			toast.success(`Brand ${newStatus === "active" ? "activated" : "deactivated"} successfully`);
		} catch (error) {
			console.error("Error toggling brand status:", error);
			setBrands(originalBrands);
			toast.error("Failed to update brand status");
		}
	}, [brands, fetchSummary]);

	if (loading) {
		return (
			<div className="container mx-auto">
				<div className="space-y-6">
					<PageHeaderSkeleton />
					<StatsCardsSkeleton />
					<DataTableSkeleton />
				</div>
			</div>
		);
	}

	const statsCards = [
		{
			title: "Total Brands",
			value: summaryData.total_brands,
			description: "All brand entries",
			icon: Package,
			className: "",
		},
		{
			title: "Active Brands",
			value: summaryData.active_brands,
			description: "Currently active",
			icon: TrendingUp,
			className: "text-green-600",
		},
		{
			title: "Inactive Brands",
			value: summaryData.inactive_brands,
			description: "Currently inactive",
			icon: ToggleLeft,
			className: "text-red-600",
		},
		{
			title: "Recent Brands",
			value: summaryData.recent_brands,
			description: "Added recently",
			icon: Package,
			className: "",
		},
	];

	return (
		<div className="container mx-auto">
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
					<div>
						<h1 className="text-3xl font-bold tracking-tight">Brand Management</h1>
						<p className="text-muted-foreground">
							Manage your brand portfolio and organize your products effectively.
						</p>
					</div>
					<Button onClick={() => setIsAddDialogOpen(true)}>
						<Plus className="mr-2 h-4 w-4" />
						Add Brand
					</Button>
				</div>

				{/* Stats Cards */}
				<div className="grid gap-4 md:grid-cols-4">
					{statsCards.map((card) => (
						<Card key={card.title} className="cursor-pointer hover:shadow-md transition-shadow">
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">{card.title}</CardTitle>
								<card.icon className="h-4 w-4 text-muted-foreground" />
							</CardHeader>
							<CardContent>
								<div className={`text-2xl font-bold ${card.className}`}>{card.value}</div>
								<p className="text-xs text-muted-foreground">{card.description}</p>
							</CardContent>
						</Card>
					))}
				</div>

				{/* Search and Filter */}
				<Card>
					<CardHeader>
						<Form {...form}>
							<form className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between" noValidate>
								<div className="flex items-center space-x-2">
									<Search className="h-4 w-4 text-muted-foreground" />
									<FormField
										control={form.control}
										name="search"
										render={({ field }) => (
											<FormItem className="w-full max-w-sm">
												<FormControl>
													<Input placeholder="Search brands by name..." {...field} className="max-w-sm" />
												</FormControl>
											</FormItem>
										)}
									/>
								</div>
								<FormField
									control={form.control}
									name="status"
									render={({ field }) => (
										<FormItem>
											<Select value={field.value} onValueChange={field.onChange}>
												<FormControl>
													<SelectTrigger className="w-[180px]">
														<SelectValue placeholder="Filter by status" />
													</SelectTrigger>
												</FormControl>
												<SelectContent>
													<SelectItem value="all">All Status</SelectItem>
													<SelectItem value="active">Active Only</SelectItem>
													<SelectItem value="inactive">Inactive Only</SelectItem>
												</SelectContent>
											</Select>
										</FormItem>
									)}
								/>
							</form>
						</Form>
					</CardHeader>
					<CardContent>
						<BrandDataTable
							data={filteredBrands}
							onView={setViewBrand}
							onEdit={setEditBrand}
							onDelete={setDeleteBrandItem}
							onToggleStatus={handleToggleStatus}
							loading={filterLoading}
						/>
					</CardContent>
				</Card>
			</div>

			{/* Dialogs */}
			<AddBrandDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} onSubmit={handleAddBrand} />
			<ViewBrandDialog brand={viewBrand} open={!!viewBrand} onOpenChange={(open) => !open && setViewBrand(null)} />
			<EditBrandDialog brand={editBrand} open={!!editBrand} onOpenChange={(open) => !open && setEditBrand(null)} onSubmit={handleEditBrand} />
			<DeleteConfirmDialog
				item={
					deleteBrandItem
						? {
								_id: deleteBrandItem._id,
								title: deleteBrandItem.title,
								slug: deleteBrandItem.title.toLowerCase().replace(/\s+/g, "-"),
								short_description: undefined,
								description: deleteBrandItem.description,
								image_url: deleteBrandItem.image,
								createdAt: deleteBrandItem.created_at,
								updatedAt: deleteBrandItem.updated_at,
						  }
						: null
				}
				itemType="brand"
				open={!!deleteBrandItem}
				onOpenChange={(open) => !open && setDeleteBrandItem(null)}
				onConfirm={() => deleteBrandItem && handleDeleteBrand(deleteBrandItem._id)}
			/>
		</div>
	);
}
