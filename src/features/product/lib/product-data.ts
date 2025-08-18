// import { Category, Product } from "../types/product";

// export const categories: Category[] = [
//   {
//     id: "1",
//     name: "Electronics",
//     slug: "electronics",
//     image: "/modern-electronics.png",
//     productCount: 24,
//   },
//   {
//     id: "2",
//     name: "Fashion",
//     slug: "fashion",
//     image: "/stylish-fashion.png",
//     productCount: 18,
//   },
//   {
//     id: "3",
//     name: "Home & Garden",
//     slug: "home-garden",
//     image: "/home-decor-garden.png",
//     productCount: 32,
//   },
//   {
//     id: "4",
//     name: "Sports",
//     slug: "sports",
//     image: "/assorted-sports-gear.png",
//     productCount: 15,
//   },
// ];

// export const products: Product[] = [
//   {
//     id: "1",
//     name: "Wireless Bluetooth Headphones",
//     description:
//       "Premium noise-cancelling wireless headphones with 30-hour battery life and crystal-clear audio quality.",
//     category: "electronics",
//     basePrice: 199,
//     images: [
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237430/w46-charm-01-500x500_fj5fsn.webp",
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237428/w46-charm-light-blue-grey-01-500x500_jv6bht.webp",
//     ],
//     variants: [
//       {
//         id: "1-black-standard",
//         color: "Black",
//         price: 199,
//         stock: 15,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237430/w46-charm-01-500x500_fj5fsn.webp",
//       },
//       {
//         id: "1-white-standard",
//         color: "White",
//         price: 199,
//         stock: 8,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237428/w46-charm-light-blue-grey-01-500x500_jv6bht.webp",
//       },
//       {
//         id: "1-blue-standard",
//         color: "Blue",
//         price: 219,
//         stock: 12,
//         image: "/placeholder-aahdz.png",
//       },
//     ],
//     rating: 4.5,
//     reviewCount: 128,
//     tags: ["wireless", "bluetooth", "noise-cancelling"],
//   },
//   {
//     id: "2",
//     name: "Premium Cotton T-Shirt",
//     description:
//       "Soft, breathable cotton t-shirt perfect for everyday wear. Made from 100% organic cotton.",
//     category: "fashion",
//     basePrice: 29,
//     images: ["/premium-navy-t-shirt.png", "/folded-cotton-tee.png"],
//     variants: [
//       {
//         id: "2-navy-s",
//         color: "Navy",
//         size: "S",
//         price: 29,
//         stock: 20,
//         image: "/premium-cotton-navy-tee-small.png",
//       },
//       {
//         id: "2-navy-m",
//         color: "Navy",
//         size: "M",
//         price: 29,
//         stock: 25,
//         image: "/navy-cotton-tee.png",
//       },
//       {
//         id: "2-navy-l",
//         color: "Navy",
//         size: "L",
//         price: 29,
//         stock: 18,
//         image: "/premium-navy-cotton-t-shirt.png",
//       },
//       {
//         id: "2-white-s",
//         color: "White",
//         size: "S",
//         price: 29,
//         stock: 15,
//         image: "/white-cotton-tee-small.png",
//       },
//       {
//         id: "2-white-m",
//         color: "White",
//         size: "M",
//         price: 29,
//         stock: 22,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "2-white-l",
//         color: "White",
//         size: "L",
//         price: 29,
//         stock: 16,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "2-gray-s",
//         color: "Gray",
//         size: "S",
//         price: 32,
//         stock: 12,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "2-gray-m",
//         color: "Gray",
//         size: "M",
//         price: 32,
//         stock: 19,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "2-gray-l",
//         color: "Gray",
//         size: "L",
//         price: 32,
//         stock: 14,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//     ],
//     rating: 4.3,
//     reviewCount: 89,
//     tags: ["cotton", "organic", "casual"],
//   },
//   {
//     id: "3",
//     name: "Smart Home Security Camera",
//     description:
//       "1080p HD security camera with night vision, motion detection, and smartphone app integration.",
//     category: "electronics",
//     basePrice: 149,
//     images: [
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
//     ],
//     variants: [
//       {
//         id: "3-indoor",
//         size: "Indoor",
//         price: 149,
//         stock: 30,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
//       },
//       {
//         id: "3-outdoor",
//         size: "Outdoor",
//         price: 189,
//         stock: 18,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237590/ipc-k6cp-3h0web-500x500_ywvgf5.webp",
//       },
//     ],
//     rating: 4.7,
//     reviewCount: 203,
//     tags: ["smart-home", "security", "1080p"],
//   },
//   {
//     id: "4",
//     name: "Ceramic Plant Pot Set",
//     description:
//       "Beautiful set of 3 ceramic plant pots with drainage holes. Perfect for indoor plants and herbs.",
//     category: "home-garden",
//     basePrice: 45,
//     images: [
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237949/713ZvA5hL9L.__AC_SX300_SY300_QL70_FMwebp__z9vghr.webp",
//       "/placeholder.svg?height=400&width=400",
//     ],
//     variants: [
//       {
//         id: "4-white-small",
//         color: "White",
//         size: "Small",
//         price: 45,
//         stock: 25,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755237949/713ZvA5hL9L.__AC_SX300_SY300_QL70_FMwebp__z9vghr.webp",
//       },
//       {
//         id: "4-white-large",
//         color: "White",
//         size: "Large",
//         price: 65,
//         stock: 15,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "4-terracotta-small",
//         color: "Terracotta",
//         size: "Small",
//         price: 42,
//         stock: 20,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "4-terracotta-large",
//         color: "Terracotta",
//         size: "Large",
//         price: 62,
//         stock: 12,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//     ],
//     rating: 4.4,
//     reviewCount: 67,
//     tags: ["ceramic", "plants", "home-decor"],
//   },
//   {
//     id: "5",
//     name: "Professional Yoga Mat",
//     description:
//       "Non-slip yoga mat made from eco-friendly materials. 6mm thick for optimal comfort and support.",
//     category: "sports",
//     basePrice: 79,
//     images: [
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346556/Yoga_Mat_Blue-Non_Brand-879c3-353758_wvgnzi.png",
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346607/Sports_House_Eco_Yoga_Mats_Rubber_6mm_Sp-Sports_House-ba23b-358631_zet1gd.png",
//     ],
//     variants: [
//       {
//         id: "5-purple",
//         color: "Purple",
//         price: 79,
//         stock: 22,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346607/Sports_House_Eco_Yoga_Mats_Rubber_6mm_Sp-Sports_House-ba23b-358631_zet1gd.png",
//       },
//       {
//         id: "5-green",
//         color: "Green",
//         price: 79,
//         stock: 18,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "5-blue",
//         color: "Blue",
//         price: 79,
//         stock: 25,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755346556/Yoga_Mat_Blue-Non_Brand-879c3-353758_wvgnzi.png",
//       },
//       {
//         id: "5-pink",
//         color: "Pink",
//         price: 84,
//         stock: 15,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//     ],
//     rating: 4.6,
//     reviewCount: 145,
//     tags: ["yoga", "fitness", "eco-friendly"],
//   },
//   {
//     id: "6",
//     name: "Minimalist Desk Lamp",
//     description:
//       "Sleek LED desk lamp with adjustable brightness and color temperature. Perfect for work and study.",
//     category: "home-garden",
//     basePrice: 89,
//     images: [
//       "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755238021/c95073080aff7140d2c5a53c760290f6.jpg_400x400q75_xjkul0.avif",
//       "/placeholder.svg?height=400&width=400",
//     ],
//     variants: [
//       {
//         id: "6-black",
//         color: "Black",
//         price: 89,
//         stock: 28,
//         image:
//           "https://res.cloudinary.com/dlhp1vm7x/image/upload/v1755238021/c95073080aff7140d2c5a53c760290f6.jpg_400x400q75_xjkul0.avif",
//       },
//       {
//         id: "6-white",
//         color: "White",
//         price: 89,
//         stock: 24,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//       {
//         id: "6-silver",
//         color: "Silver",
//         price: 94,
//         stock: 16,
//         image: "/placeholder.svg?height=400&width=400",
//       },
//     ],
//     rating: 4.5,
//     reviewCount: 92,
//     tags: ["led", "adjustable", "modern"],
//   },
// ];

// export function getProductsByCategory(category: string): Product[] {
//   return products.filter((product) => product.category === category);
// }

// export function searchProducts(query: string): Product[] {
//   const lowercaseQuery = query.toLowerCase();
//   return products.filter(
//     (product) =>
//       product.name.toLowerCase().includes(lowercaseQuery) ||
//       product.description.toLowerCase().includes(lowercaseQuery) ||
//       product.tags.some((tag: string) =>
//         tag.toLowerCase().includes(lowercaseQuery)
//       )
//   );
// }

// export function getProductById(id: string): Product | undefined {
//   return products.find((product) => product.id === id);
// }
