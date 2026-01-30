// export interface Category {
//   id: string;
//   title: string;
//   description: string;
//   fullDescription: string;
//   banners: string[];
//   subcategories: Subcategory[];
// }

// export interface Subcategory {
//   id: string;
//   title: string;
//   description: string;
//   image: string;
// }

// export interface HeroBanner {
//   id: string;
//   image: string;
//   title?: string;
//   description?: string;
//   redirectUrl: string;
// }

// export const categories: Category[] = [
//   {
//     id: "electronics",
//     title: "Electronics",
//     description: "Latest gadgets and tech",
//     fullDescription:
//       "Discover the latest in technology with our comprehensive electronics collection featuring smartphones, laptops, smart home devices, and cutting-edge gadgets.",
//     banners: ["/modern-electronics.png"],
//     subcategories: [
//       {
//         id: "smartphones",
//         title: "Smartphones",
//         description: "Latest mobile devices",
//         image: "/placeholder.svg?height=64&width=64&text=Phone",
//       },
//       {
//         id: "laptops",
//         title: "Laptops",
//         description: "High-performance computers",
//         image: "/placeholder.svg?height=64&width=64&text=Laptop",
//       },
//       {
//         id: "headphones",
//         title: "Headphones",
//         description: "Premium audio experience",
//         image: "/placeholder.svg?height=64&width=64&text=Headphones",
//       },
//       {
//         id: "smart-home",
//         title: "Smart Home",
//         description: "Connected living solutions",
//         image: "/placeholder.svg?height=64&width=64&text=Smart+Home",
//       },
//       {
//         id: "cameras",
//         title: "Cameras",
//         description: "Capture every moment",
//         image: "/placeholder.svg?height=64&width=64&text=Camera",
//       },
//       {
//         id: "gaming",
//         title: "Gaming",
//         description: "Gaming gear and consoles",
//         image: "/placeholder.svg?height=64&width=64&text=Gaming",
//       },
//     ],
//   },
//   {
//     id: "fashion",
//     title: "Fashion",
//     description: "Trendy clothing and accessories",
//     fullDescription:
//       "Stay stylish with our curated fashion collection featuring the latest trends in clothing, shoes, accessories, and seasonal wear for all occasions.",
//     banners: ["/stylish-fashion.png"],
//     subcategories: [
//       {
//         id: "mens-clothing",
//         title: "Men's Clothing",
//         description: "Stylish apparel for men",
//         image: "/placeholder.svg?height=64&width=64&text=Men+Shirt",
//       },
//       {
//         id: "womens-clothing",
//         title: "Women's Clothing",
//         description: "Fashion-forward women's wear",
//         image: "/placeholder.svg?height=64&width=64&text=Women+Dress",
//       },
//       {
//         id: "shoes",
//         title: "Shoes",
//         description: "Footwear for every occasion",
//         image: "/placeholder.svg?height=64&width=64&text=Shoes",
//       },
//       {
//         id: "accessories",
//         title: "Accessories",
//         description: "Complete your look",
//         image: "/placeholder.svg?height=64&width=64&text=Accessories",
//       },
//       {
//         id: "bags",
//         title: "Bags",
//         description: "Stylish and functional bags",
//         image: "/placeholder.svg?height=64&width=64&text=Bag",
//       },
//       {
//         id: "jewelry",
//         title: "Jewelry",
//         description: "Elegant jewelry pieces",
//         image: "/placeholder.svg?height=64&width=64&text=Jewelry",
//       },
//     ],
//   },
//   {
//     id: "home-garden",
//     title: "Home & Garden",
//     description: "Everything for your home",
//     fullDescription:
//       "Transform your living space with our home and garden collection featuring furniture, decor, kitchen essentials, and outdoor living solutions.",
//     banners: ["/home-decor-garden.png"],
//     subcategories: [
//       {
//         id: "furniture",
//         title: "Furniture",
//         description: "Comfortable and stylish furniture",
//         image: "/placeholder.svg?height=64&width=64&text=Furniture",
//       },
//       {
//         id: "decor",
//         title: "Home Decor",
//         description: "Beautiful decorative items",
//         image: "/placeholder.svg?height=64&width=64&text=Decor",
//       },
//       {
//         id: "kitchen",
//         title: "Kitchen",
//         description: "Essential kitchen tools",
//         image: "/placeholder.svg?height=64&width=64&text=Kitchen",
//       },
//       {
//         id: "garden",
//         title: "Garden",
//         description: "Outdoor living essentials",
//         image: "/placeholder.svg?height=64&width=64&text=Garden",
//       },
//       {
//         id: "lighting",
//         title: "Lighting",
//         description: "Illuminate your space",
//         image: "/placeholder.svg?height=64&width=64&text=Light",
//       },
//       {
//         id: "storage",
//         title: "Storage",
//         description: "Organize your home",
//         image: "/placeholder.svg?height=64&width=64&text=Storage",
//       },
//     ],
//   },
//   {
//     id: "sports",
//     title: "Sports & Fitness",
//     description: "Gear for active lifestyle",
//     fullDescription:
//       "Stay active and healthy with our sports and fitness collection featuring workout equipment, athletic wear, outdoor gear, and wellness products.",
//     banners: ["/assorted-sports-gear.png"],
//     subcategories: [
//       {
//         id: "fitness-equipment",
//         title: "Fitness Equipment",
//         description: "Home gym essentials",
//         image: "/placeholder.svg?height=64&width=64&text=Fitness",
//       },
//       {
//         id: "athletic-wear",
//         title: "Athletic Wear",
//         description: "Performance clothing",
//         image: "/placeholder.svg?height=64&width=64&text=Athletic",
//       },
//       {
//         id: "outdoor-gear",
//         title: "Outdoor Gear",
//         description: "Adventure equipment",
//         image: "/placeholder.svg?height=64&width=64&text=Outdoor",
//       },
//       {
//         id: "team-sports",
//         title: "Team Sports",
//         description: "Equipment for team games",
//         image: "/placeholder.svg?height=64&width=64&text=Team+Sports",
//       },
//       {
//         id: "water-sports",
//         title: "Water Sports",
//         description: "Aquatic activities gear",
//         image: "/placeholder.svg?height=64&width=64&text=Water+Sports",
//       },
//       {
//         id: "wellness",
//         title: "Wellness",
//         description: "Health and recovery products",
//         image: "/placeholder.svg?height=64&width=64&text=Wellness",
//       },
//     ],
//   },
// ];

// export const heroBanners: HeroBanner[] = [
//   {
//     id: "banner1",
//     image:
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755233918/e54a62fe-5c83-4e76-a6d8-c5cd0fe39caf_uusfbp.jpg",
//     title: "Summer Sale",
//     description: "Up to 50% off on selected items",
//     redirectUrl: "/categories/fashion",
//   },
//   {
//     id: "banner2",
//     image:
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755238627/Untitled_design_hocvxp.png",
//     title: "Latest Electronics",
//     description: "Discover cutting-edge technology",
//     redirectUrl: "/categories/electronics",
//   },
//   {
//     id: "banner3",
//     image:
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755239943/Untitled_design_1_pvh3ro.png",
//     title: "Home Makeover",
//     description: "Transform your living space",
//     redirectUrl: "/categories/home-garden",
//   },
// ];

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  fullDescription: string;
  banners: string[];
  subcategories: Subcategory[];
  productCount?: number;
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

export interface ProductVariant {
  id: string;
  color?: string;
  size?: string;
  price: number;
  stock: number;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  subcategory?: string;
  basePrice: number;
  images: string[];
  variants: ProductVariant[];
  rating: number;
  reviewCount: number;
  tags: string[];
  payment_option?: "partial-payment" | "full-payment" | "no-payment";
  partial_payment_amount?: number;
}

export const categories: Category[] = [
  {
    id: "electronics",
    slug: "electronics",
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
    slug: "fashion",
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
    slug: "home-garden",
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
    slug: "sports",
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
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755233918/e54a62fe-5c83-4e76-a6d8-c5cd0fe39caf_uusfbp.jpg",
    title: "Summer Sale",
    description: "Up to 50% off on selected items",
    redirectUrl: "/categories/fashion",
  },
  {
    id: "banner2",
    image:
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755238627/Untitled_design_hocvxp.png",
    title: "Latest Electronics",
    description: "Discover cutting-edge technology",
    redirectUrl: "/categories/electronics",
  },
  {
    id: "banner3",
    image:
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755239943/Untitled_design_1_pvh3ro.png",
    title: "Home Makeover",
    description: "Transform your living space",
    redirectUrl: "/categories/home-garden",
  },
];

export const products: Product[] = [
  {
    id: "1",
    name: "Wireless Bluetooth Headphones",
    description:
      "Premium noise-cancelling wireless headphones with 30-hour battery life and crystal-clear audio quality.",
    category: "electronics",
    subcategory: "headphones",
    basePrice: 199,
    images: [
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237430/w46-charm-01-500x500_fj5fsn.webp",
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237428/w46-charm-light-blue-grey-01-500x500_jv6bht.webp",
    ],
    variants: [
      {
        id: "1-black-standard",
        color: "Black",
        price: 199,
        stock: 15,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237430/w46-charm-01-500x500_fj5fsn.webp",
      },
      {
        id: "1-white-standard",
        color: "White",
        price: 199,
        stock: 8,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237428/w46-charm-light-blue-grey-01-500x500_jv6bht.webp",
      },
      {
        id: "1-blue-standard",
        color: "Blue",
        price: 219,
        stock: 12,
        image: "/placeholder-aahdz.png",
      },
    ],
    rating: 4.5,
    reviewCount: 128,
    tags: ["wireless", "bluetooth", "noise-cancelling"],
  },
  {
    id: "2",
    name: "Premium Cotton T-Shirt",
    description:
      "Soft, breathable cotton t-shirt perfect for everyday wear. Made from 100% organic cotton.",
    category: "fashion",
    subcategory: "mens-clothing",
    basePrice: 29,
    images: ["/premium-navy-t-shirt.png", "/folded-cotton-tee.png"],
    variants: [
      {
        id: "2-navy-s",
        color: "Navy",
        size: "S",
        price: 29,
        stock: 20,
        image: "/premium-cotton-navy-tee-small.png",
      },
      {
        id: "2-navy-m",
        color: "Navy",
        size: "M",
        price: 29,
        stock: 25,
        image: "/navy-cotton-tee.png",
      },
      {
        id: "2-navy-l",
        color: "Navy",
        size: "L",
        price: 29,
        stock: 18,
        image: "/premium-navy-cotton-t-shirt.png",
      },
      {
        id: "2-white-s",
        color: "White",
        size: "S",
        price: 29,
        stock: 15,
        image: "/white-cotton-tee-small.png",
      },
      {
        id: "2-white-m",
        color: "White",
        size: "M",
        price: 29,
        stock: 22,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "2-white-l",
        color: "White",
        size: "L",
        price: 29,
        stock: 16,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "2-gray-s",
        color: "Gray",
        size: "S",
        price: 32,
        stock: 12,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "2-gray-m",
        color: "Gray",
        size: "M",
        price: 32,
        stock: 19,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "2-gray-l",
        color: "Gray",
        size: "L",
        price: 32,
        stock: 14,
        image: "/placeholder.svg?height=400&width=400",
      },
    ],
    rating: 4.3,
    reviewCount: 89,
    tags: ["cotton", "organic", "casual"],
  },
  {
    id: "3",
    name: "Smart Home Security Camera",
    description:
      "1080p HD security camera with night vision, motion detection, and smartphone app integration.",
    category: "electronics",
    subcategory: "cameras",
    basePrice: 149,
    images: [
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
    ],
    variants: [
      {
        id: "3-indoor",
        size: "Indoor",
        price: 149,
        stock: 30,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
      },
      {
        id: "3-outdoor",
        size: "Outdoor",
        price: 189,
        stock: 18,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
      },
    ],
    rating: 4.7,
    reviewCount: 203,
    tags: ["smart-home", "security", "1080p"],
  },
  {
    id: "4",
    name: "Ceramic Plant Pot Set",
    description:
      "Beautiful set of 3 ceramic plant pots with drainage holes. Perfect for indoor plants and herbs.",
    category: "home-garden",
    subcategory: "decor",
    basePrice: 45,
    images: [
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237949/713ZvA5hL9L.__AC_SX300_SY300_QL70_FMwebp__z9vghr.webp",
      "/placeholder.svg?height=400&width=400",
    ],
    variants: [
      {
        id: "4-white-small",
        color: "White",
        size: "Small",
        price: 45,
        stock: 25,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237949/713ZvA5hL9L.__AC_SX300_SY300_QL70_FMwebp__z9vghr.webp",
      },
      {
        id: "4-white-large",
        color: "White",
        size: "Large",
        price: 65,
        stock: 15,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "4-terracotta-small",
        color: "Terracotta",
        size: "Small",
        price: 42,
        stock: 20,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "4-terracotta-large",
        color: "Terracotta",
        size: "Large",
        price: 62,
        stock: 12,
        image: "/placeholder.svg?height=400&width=400",
      },
    ],
    rating: 4.4,
    reviewCount: 67,
    tags: ["ceramic", "plants", "home-decor"],
  },
  {
    id: "5",
    name: "Professional Yoga Mat",
    description:
      "Non-slip yoga mat made from eco-friendly materials. 6mm thick for optimal comfort and support.",
    category: "sports",
    subcategory: "fitness-equipment",
    basePrice: 79,
    images: [
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346556/Yoga_Mat_Blue-Non_Brand-879c3-353758_wvgnzi.png",
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346607/Sports_House_Eco_Yoga_Mats_Rubber_6mm_Sp-Sports_House-ba23b-358631_zet1gd.png",
    ],
    variants: [
      {
        id: "5-purple",
        color: "Purple",
        price: 79,
        stock: 22,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346607/Sports_House_Eco_Yoga_Mats_Rubber_6mm_Sp-Sports_House-ba23b-358631_zet1gd.png",
      },
      {
        id: "5-green",
        color: "Green",
        price: 79,
        stock: 18,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "5-blue",
        color: "Blue",
        price: 79,
        stock: 25,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346556/Yoga_Mat_Blue-Non_Brand-879c3-353758_wvgnzi.png",
      },
      {
        id: "5-pink",
        color: "Pink",
        price: 84,
        stock: 15,
        image: "/placeholder.svg?height=400&width=400",
      },
    ],
    rating: 4.6,
    reviewCount: 145,
    tags: ["yoga", "fitness", "eco-friendly"],
  },
  {
    id: "6",
    name: "Minimalist Desk Lamp",
    description:
      "Sleek LED desk lamp with adjustable brightness and color temperature. Perfect for work and study.",
    category: "home-garden",
    subcategory: "lighting",
    basePrice: 89,
    images: [
      "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755238021/c95073080aff7140d2c5a53c760290f6.jpg_400x400q75_xjkul0.avif",
      "/placeholder.svg?height=400&width=400",
    ],
    variants: [
      {
        id: "6-black",
        color: "Black",
        price: 89,
        stock: 28,
        image:
          "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755238021/c95073080aff7140d2c5a53c760290f6.jpg_400x400q75_xjkul0.avif",
      },
      {
        id: "6-white",
        color: "White",
        price: 89,
        stock: 25,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "6-gold",
        color: "Gold",
        price: 99,
        stock: 12,
        image: "/placeholder.svg?height=400&width=400",
      },
    ],
    rating: 4.2,
    reviewCount: 58,
    tags: ["LED", "desk-lamp", "lighting"],
  },
];

export function getProductsByCategory(category: string): Product[] {
  return products.filter((product) => product.category === category);
}

export function searchProducts(query: string): Product[] {
  const lowercaseQuery = query.toLowerCase();
  return products.filter(
    (product) =>
      product.name.toLowerCase().includes(lowercaseQuery) ||
      product.description.toLowerCase().includes(lowercaseQuery) ||
      product.tags.some((tag: string) =>
        tag.toLowerCase().includes(lowercaseQuery),
      ),
  );
}

export function getProductById(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
