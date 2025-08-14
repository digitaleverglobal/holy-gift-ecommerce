import { Category, Product } from "../types/product";

export const categories: Category[] = [
  {
    id: "1",
    name: "Electronics",
    slug: "electronics",
    image: "/modern-electronics.png",
    productCount: 24,
  },
  {
    id: "2",
    name: "Fashion",
    slug: "fashion",
    image: "/stylish-fashion.png",
    productCount: 18,
  },
  {
    id: "3",
    name: "Home & Garden",
    slug: "home-garden",
    image: "/home-decor-garden.png",
    productCount: 32,
  },
  {
    id: "4",
    name: "Sports",
    slug: "sports",
    image: "/assorted-sports-gear.png",
    productCount: 15,
  },
];

export const products: Product[] = [
  {
    id: "1",
    name: "Wireless Bluetooth Headphones",
    description:
      "Premium noise-cancelling wireless headphones with 30-hour battery life and crystal-clear audio quality.",
    category: "electronics",
    basePrice: 199,
    images: ["/placeholder-icvx4.png", "/placeholder-krj8p.png"],
    variants: [
      {
        id: "1-black-standard",
        color: "Black",
        price: 199,
        stock: 15,
        image: "/placeholder-icvx4.png",
      },
      {
        id: "1-white-standard",
        color: "White",
        price: 199,
        stock: 8,
        image: "/placeholder-d6esa.png",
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
    basePrice: 149,
    images: [
      "/placeholder.svg?height=400&width=400",
      "/placeholder.svg?height=400&width=400",
    ],
    variants: [
      {
        id: "3-indoor",
        size: "Indoor",
        price: 149,
        stock: 30,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "3-outdoor",
        size: "Outdoor",
        price: 189,
        stock: 18,
        image: "/placeholder.svg?height=400&width=400",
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
    basePrice: 45,
    images: [
      "/placeholder.svg?height=400&width=400",
      "/placeholder.svg?height=400&width=400",
    ],
    variants: [
      {
        id: "4-white-small",
        color: "White",
        size: "Small",
        price: 45,
        stock: 25,
        image: "/placeholder.svg?height=400&width=400",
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
    basePrice: 79,
    images: [
      "/placeholder.svg?height=400&width=400",
      "/placeholder.svg?height=400&width=400",
    ],
    variants: [
      {
        id: "5-purple",
        color: "Purple",
        price: 79,
        stock: 22,
        image: "/placeholder.svg?height=400&width=400",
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
        image: "/placeholder.svg?height=400&width=400",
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
    basePrice: 89,
    images: [
      "/placeholder.svg?height=400&width=400",
      "/placeholder.svg?height=400&width=400",
    ],
    variants: [
      {
        id: "6-black",
        color: "Black",
        price: 89,
        stock: 28,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "6-white",
        color: "White",
        price: 89,
        stock: 24,
        image: "/placeholder.svg?height=400&width=400",
      },
      {
        id: "6-silver",
        color: "Silver",
        price: 94,
        stock: 16,
        image: "/placeholder.svg?height=400&width=400",
      },
    ],
    rating: 4.5,
    reviewCount: 92,
    tags: ["led", "adjustable", "modern"],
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
        tag.toLowerCase().includes(lowercaseQuery)
      )
  );
}

export function getProductById(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}
