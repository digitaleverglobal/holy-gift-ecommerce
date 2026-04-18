const HeaderPurchase = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) => {
  return (
    <div className="">
      <h1 className="text-2xl font-semibold  ">{title}</h1>
      <p className="text-muted-foreground text-base">{subtitle}</p>
    </div>
  );
};

export default HeaderPurchase;
