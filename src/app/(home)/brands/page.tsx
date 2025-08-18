import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/features/product/components/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { Footer } from "@/features/product/components/footer";

const brands = [
  {
    id: "apple",
    name: "Apple",
    description: "Premium technology products",
    logo: "/placeholder.svg?height=80&width=80&text=Apple",
    category: "Electronics",
    productCount: 45,
  },
  {
    id: "samsung",
    name: "Samsung",
    description: "Innovation for everyone",
    logo: "/placeholder.svg?height=80&width=80&text=Samsung",
    category: "Electronics",
    productCount: 38,
  },
  {
    id: "nike",
    name: "Nike",
    description: "Just do it",
    logo: "/placeholder.svg?height=80&width=80&text=Nike",
    category: "Sports",
    productCount: 52,
  },
  {
    id: "adidas",
    name: "Adidas",
    description: "Impossible is nothing",
    logo: "/placeholder.svg?height=80&width=80&text=Adidas",
    category: "Sports",
    productCount: 41,
  },
  {
    id: "zara",
    name: "Zara",
    description: "Fashion forward clothing",
    logo: "/placeholder.svg?height=80&width=80&text=Zara",
    category: "Fashion",
    productCount: 67,
  },
  {
    id: "ikea",
    name: "IKEA",
    description: "Affordable home solutions",
    logo: "/placeholder.svg?height=80&width=80&text=IKEA",
    category: "Home & Garden",
    productCount: 89,
  },
];

export default function BrandsPage() {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Brands", href: "/brands" },
            ]}
          />

          <div className="mt-8">
            <div className="text-center mb-12">
              <h1 className="text-4xl font-bold text-foreground mb-4">
                Our Brands
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Discover products from the world's most trusted and innovative
                brands
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {brands.map((brand) => (
                <Card
                  key={brand.id}
                  className="group hover:shadow-lg transition-all duration-300"
                >
                  <CardContent className="p-6 text-center">
                    <div className="w-20 h-20 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
                      <img
                        src={brand.logo || "/placeholder.svg"}
                        alt={brand.name}
                        className="w-16 h-16 object-contain"
                      />
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-2">
                      {brand.name}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {brand.description}
                    </p>
                    <div className="flex items-center justify-center space-x-2 mb-4">
                      <Badge variant="outline">{brand.category}</Badge>
                      <Badge variant="secondary">
                        {brand.productCount} products
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
