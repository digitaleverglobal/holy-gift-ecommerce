const HeaderPurchase = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) => {
  return (
    <div className="relative rounded p-8 bg-gradient-to-br from-green-500 to-teal-600 transform  transition-all duration-300 overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
      <div className="relative z-10">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-white mb-2 tracking-tight drop-shadow-md">
            {title}
          </h1>
          <p className="text-white/80 text-lg">{subtitle}</p>
          <div className="mt-4 h-1 w-24 bg-white/30 mx-auto rounded-full"></div>
        </div>
      </div>
    </div>
  );
};

export default HeaderPurchase;
