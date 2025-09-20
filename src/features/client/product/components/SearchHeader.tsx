"use client";

interface SearchHeaderProps {
  query: string;
  resultCount: number;
  totalCount: number;
}

export function SearchHeader({
  query,
  resultCount,
  totalCount,
}: SearchHeaderProps) {
  return (
    <div className="mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-2xl font-semibold text-foreground">
            {query ? `Search Results for "${query}"` : "All Products"}
          </h1>
          <p className="text-muted-foreground mt-1">
            Showing {resultCount} of {totalCount} products
          </p>
        </div>
      </div>
    </div>
  );
}
