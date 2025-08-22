import { Button } from "../ui/button";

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

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-4">
      {/* Left side: Showing x to y of z results */}
      <div className="text-sm text-muted-foreground">
        Showing {start} to {end} of {pagination.total} results
      </div>

      {/* Right side: Prev / Page / Next */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => updateQuery("page", String(currentPage - 1))}
        >
          Prev
        </Button>

        <span className="text-sm font-medium">{currentPage}</span>

        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= pagination.totalPages}
          onClick={() => updateQuery("page", String(currentPage + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
