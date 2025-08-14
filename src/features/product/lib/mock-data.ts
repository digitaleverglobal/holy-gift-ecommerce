export interface Category {
  id: string;
  title: string;
  description: string;
  fullDescription: string;
  banners: string[];
  subcategories: Subcategory[];
}

export interface Subcategory {
  id: string;
  title: string;
  description: string;
  image: string;
}

export interface HeroBanner {
  id: string;
  image: string;
  title?: string;
  description?: string;
  redirectUrl: string;
}

export const categories: Category[] = [
  {
    id: "electronics",
    title: "Electronics",
    description: "Latest gadgets and tech",
    fullDescription:
      "Discover the latest in technology with our comprehensive electronics collection featuring smartphones, laptops, smart home devices, and cutting-edge gadgets.",
    banners: ["/modern-electronics.png"],
    subcategories: [
      {
        id: "smartphones",
        title: "Smartphones",
        description: "Latest mobile devices",
        image: "/placeholder.svg?height=64&width=64&text=Phone",
      },
      {
        id: "laptops",
        title: "Laptops",
        description: "High-performance computers",
        image: "/placeholder.svg?height=64&width=64&text=Laptop",
      },
      {
        id: "headphones",
        title: "Headphones",
        description: "Premium audio experience",
        image: "/placeholder.svg?height=64&width=64&text=Headphones",
      },
      {
        id: "smart-home",
        title: "Smart Home",
        description: "Connected living solutions",
        image: "/placeholder.svg?height=64&width=64&text=Smart+Home",
      },
      {
        id: "cameras",
        title: "Cameras",
        description: "Capture every moment",
        image: "/placeholder.svg?height=64&width=64&text=Camera",
      },
      {
        id: "gaming",
        title: "Gaming",
        description: "Gaming gear and consoles",
        image: "/placeholder.svg?height=64&width=64&text=Gaming",
      },
    ],
  },
  {
    id: "fashion",
    title: "Fashion",
    description: "Trendy clothing and accessories",
    fullDescription:
      "Stay stylish with our curated fashion collection featuring the latest trends in clothing, shoes, accessories, and seasonal wear for all occasions.",
    banners: ["/stylish-fashion.png"],
    subcategories: [
      {
        id: "mens-clothing",
        title: "Men's Clothing",
        description: "Stylish apparel for men",
        image: "/placeholder.svg?height=64&width=64&text=Men+Shirt",
      },
      {
        id: "womens-clothing",
        title: "Women's Clothing",
        description: "Fashion-forward women's wear",
        image: "/placeholder.svg?height=64&width=64&text=Women+Dress",
      },
      {
        id: "shoes",
        title: "Shoes",
        description: "Footwear for every occasion",
        image: "/placeholder.svg?height=64&width=64&text=Shoes",
      },
      {
        id: "accessories",
        title: "Accessories",
        description: "Complete your look",
        image: "/placeholder.svg?height=64&width=64&text=Accessories",
      },
      {
        id: "bags",
        title: "Bags",
        description: "Stylish and functional bags",
        image: "/placeholder.svg?height=64&width=64&text=Bag",
      },
      {
        id: "jewelry",
        title: "Jewelry",
        description: "Elegant jewelry pieces",
        image: "/placeholder.svg?height=64&width=64&text=Jewelry",
      },
    ],
  },
  {
    id: "home-garden",
    title: "Home & Garden",
    description: "Everything for your home",
    fullDescription:
      "Transform your living space with our home and garden collection featuring furniture, decor, kitchen essentials, and outdoor living solutions.",
    banners: ["/home-decor-garden.png"],
    subcategories: [
      {
        id: "furniture",
        title: "Furniture",
        description: "Comfortable and stylish furniture",
        image: "/placeholder.svg?height=64&width=64&text=Furniture",
      },
      {
        id: "decor",
        title: "Home Decor",
        description: "Beautiful decorative items",
        image: "/placeholder.svg?height=64&width=64&text=Decor",
      },
      {
        id: "kitchen",
        title: "Kitchen",
        description: "Essential kitchen tools",
        image: "/placeholder.svg?height=64&width=64&text=Kitchen",
      },
      {
        id: "garden",
        title: "Garden",
        description: "Outdoor living essentials",
        image: "/placeholder.svg?height=64&width=64&text=Garden",
      },
      {
        id: "lighting",
        title: "Lighting",
        description: "Illuminate your space",
        image: "/placeholder.svg?height=64&width=64&text=Light",
      },
      {
        id: "storage",
        title: "Storage",
        description: "Organize your home",
        image: "/placeholder.svg?height=64&width=64&text=Storage",
      },
    ],
  },
  {
    id: "sports",
    title: "Sports & Fitness",
    description: "Gear for active lifestyle",
    fullDescription:
      "Stay active and healthy with our sports and fitness collection featuring workout equipment, athletic wear, outdoor gear, and wellness products.",
    banners: ["/assorted-sports-gear.png"],
    subcategories: [
      {
        id: "fitness-equipment",
        title: "Fitness Equipment",
        description: "Home gym essentials",
        image: "/placeholder.svg?height=64&width=64&text=Fitness",
      },
      {
        id: "athletic-wear",
        title: "Athletic Wear",
        description: "Performance clothing",
        image: "/placeholder.svg?height=64&width=64&text=Athletic",
      },
      {
        id: "outdoor-gear",
        title: "Outdoor Gear",
        description: "Adventure equipment",
        image: "/placeholder.svg?height=64&width=64&text=Outdoor",
      },
      {
        id: "team-sports",
        title: "Team Sports",
        description: "Equipment for team games",
        image: "/placeholder.svg?height=64&width=64&text=Team+Sports",
      },
      {
        id: "water-sports",
        title: "Water Sports",
        description: "Aquatic activities gear",
        image: "/placeholder.svg?height=64&width=64&text=Water+Sports",
      },
      {
        id: "wellness",
        title: "Wellness",
        description: "Health and recovery products",
        image: "/placeholder.svg?height=64&width=64&text=Wellness",
      },
    ],
  },
];

export const heroBanners: HeroBanner[] = [
  {
    id: "banner1",
    image:
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
    title: "Summer Sale",
    description: "Up to 50% off on selected items",
    redirectUrl: "/categories/fashion",
  },
  {
    id: "banner2",
    image:
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
    title: "Latest Electronics",
    description: "Discover cutting-edge technology",
    redirectUrl: "/categories/electronics",
  },
  {
    id: "banner3",
    image:
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
    title: "Home Makeover",
    description: "Transform your living space",
    redirectUrl: "/categories/home-garden",
  },
];
