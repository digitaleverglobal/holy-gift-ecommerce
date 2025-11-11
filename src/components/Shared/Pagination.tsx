import { Button } from "../ui/button";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

const Pagination = ({
  pagination,
  currentPage,
  updateQuery,
}: {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  currentPage: number;
  updateQuery: (key: string, value: string) => void;
}) => {
  const start = (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(pagination.page * pagination.limit, pagination.total);

  // Generate page numbers to display
  const generatePageNumbers = () => {
    const delta = 2; // Number of pages to show on each side of current page
    const range = [];
    const rangeWithDots = [];

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(pagination.totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, "...");
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < pagination.totalPages - 1) {
      rangeWithDots.push("...", pagination.totalPages);
    } else {
      if (pagination.totalPages > 1) {
        rangeWithDots.push(pagination.totalPages);
      }
    }

    return rangeWithDots;
  };

  const pageNumbers = generatePageNumbers();

  if (pagination.totalPages <= 1) {
    return (
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-4">
        <div className="text-sm text-muted-foreground">
          Showing {start} to {end} of {pagination.total} results
        </div>
      </div>
    );
  }

  return (
    <div className="flex  w-full flex-col md:flex-row md:items-center md:justify-between gap-4 py-2">
      {/* Left side: Showing x to y of z results */}
      <div className="text-sm text-muted-foreground">
        Showing {start} to {end} of {pagination.total} results
      </div>

      {/* Right side: Enhanced pagination controls */}
      <div className="flex items-center gap-1">
        {/* First page button */}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => updateQuery("page", "1")}
          className="px-2"
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>

        {/* Previous page button */}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => updateQuery("page", String(currentPage - 1))}
          className="px-2"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {/* Page numbers */}
        {pageNumbers.map((pageNum, index) => {
          if (pageNum === "...") {
            return (
              <span
                key={`dots-${index}`}
                className="px-2 text-muted-foreground"
              >
                ...
              </span>
            );
          }

          const isCurrentPage = pageNum === currentPage;
          return (
            <Button
              key={pageNum}
              variant={isCurrentPage ? "default" : "outline"}
              size="sm"
              onClick={() => updateQuery("page", String(pageNum))}
              className={`min-w-[36px] ${
                isCurrentPage
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              }`}
            >
              {pageNum}
            </Button>
          );
        })}

        {/* Next page button */}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= pagination.totalPages}
          onClick={() => updateQuery("page", String(currentPage + 1))}
          className="px-2"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        {/* Last page button */}
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= pagination.totalPages}
          onClick={() => updateQuery("page", String(pagination.totalPages))}
          className="px-2"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
