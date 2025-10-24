function NavigationSkeleton() {
  return (
    <>
      {/* Top Header Skeleton */}
      <div className="bg-[#212222]/90 text-white py-2">
        <div className="w-full md:max-w-5/6 mx-auto md:px-0 px-4">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="h-4 bg-gray-600 rounded w-32 animate-pulse"></div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="h-4 bg-gray-600 rounded w-20 animate-pulse"></div>
              <div className="flex space-x-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-4 h-4 bg-gray-600 rounded animate-pulse"
                  ></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Skeleton */}
      <nav className="bg-white w-full md:max-w-5/6 mx-auto shadow-none border-b border-gray-100">
        <div className="px-4 md:px-0">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Logo Skeleton */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-6 bg-gray-200 rounded w-24 animate-pulse"></div>
            </div>

            {/* Desktop Navigation Items Skeleton */}
            <div className="hidden md:flex items-center space-x-6 flex-1 justify-center">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-4 bg-gray-200 rounded w-16 animate-pulse"
                ></div>
              ))}
            </div>

            {/* Search Bar Skeleton */}
            <div className="hidden md:flex items-center justify-end flex-1 max-w-lg">
              <div className="w-full h-10 bg-gray-200 rounded-lg animate-pulse"></div>
            </div>

            {/* Mobile Menu Button Skeleton */}
            <div className="md:hidden w-5 h-5 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>
      </nav>
    </>
  );
}
export default NavigationSkeleton;
