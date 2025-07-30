// Mock data for the e-commerce application
export interface Category {
  id: number;
  title: string;
  description: string;
  fullDescription: string;
  banners: string[];
  parent_category: null;
  subcategories: Subcategory[];
}

export interface Subcategory {
  id: number;
  title: string;
  description: string;
  image: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice: number;
  image: string;
  rating: number;
  reviews: number;
  category: string;
  badge?: string;
}

export interface HeroBanner {
  id: number;
  image: string;
  redirectUrl: string;
  title?: string;
  description?: string;
}

export const heroBanners: HeroBanner[] = [
  {
    id: 1,
    image:
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=1200",
    redirectUrl: "/featured/art-supplies",
    title: "Premium Art Supplies",
    description:
      "Discover our exclusive collection of professional art materials",
  },
  {
    id: 2,
    image:
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=1200",
    redirectUrl: "/sale/winter-collection",
    title: "Winter Sale",
    description: "Up to 50% off on selected painting supplies",
  },
  {
    id: 3,
    image:
      "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=1200",
    redirectUrl: "/new-arrivals",
    title: "New Arrivals",
    description: "Latest additions to our art supply collection",
  },
  {
    id: 4,
    image:
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=1200",
    redirectUrl: "/workshops",
    title: "Art Workshops",
    description: "Join our hands-on painting workshops",
  },
];

export const categories: Category[] = [
  {
    id: 1,
    title: "PAINTS",
    description: "High-quality paints for all your artistic needs",
    fullDescription:
      "Professional grade paints including acrylics, oils, watercolors, and specialty paints for various artistic techniques and surfaces.",
    banners: [
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 11,
        title: "Acrylic Paints",
        description: "Fast-drying, versatile acrylic paints",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 12,
        title: "Oil Paints",
        description: "Traditional oil-based paints for fine art",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 13,
        title: "Watercolors",
        description: "Transparent watercolor paints",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 14,
        title: "Gouache Paints",
        description: "Opaque watercolor paints",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 15,
        title: "Tempera Paints",
        description: "Fast-drying poster paints",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 2,
    title: "BRUSHES",
    description: "Professional brushes for every painting technique",
    fullDescription:
      "Complete range of artist brushes including synthetic, natural hair, and specialty brushes for different painting mediums and techniques.",
    banners: [
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 21,
        title: "Flat Brushes",
        description: "Wide brushes for broad strokes",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 22,
        title: "Round Brushes",
        description: "Pointed brushes for detail work",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 23,
        title: "Detail Brushes",
        description: "Fine brushes for intricate work",
        image:
          "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 24,
        title: "Fan Brushes",
        description: "Specialty brushes for textures",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 25,
        title: "Liner Brushes",
        description: "Ultra-fine brushes for lines",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 3,
    title: "CANVASES",
    description: "Premium canvases in various shapes and sizes",
    fullDescription:
      "High-quality stretched canvases, canvas boards, and canvas rolls suitable for all painting mediums and artistic styles.",
    banners: [
      "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 31,
        title: "Square Canvas",
        description: "Perfect square canvases",
        image:
          "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 32,
        title: "Round Canvas",
        description: "Circular canvases for unique art",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 33,
        title: "Heart Canvas",
        description: "Heart-shaped canvases",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 34,
        title: "Triangle Canvas",
        description: "Triangular canvases",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 4,
    title: "COLOUR PALETTES",
    description: "Mixing palettes for color blending",
    fullDescription:
      "Professional color mixing palettes including disposable, glass, and wooden palettes for all painting techniques.",
    banners: [
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 41,
        title: "Wooden Palettes",
        description: "Traditional wooden mixing palettes",
        image:
          "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 42,
        title: "Glass Palettes",
        description: "Easy-to-clean glass palettes",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 43,
        title: "Paper Palettes",
        description: "Disposable paper palettes",
        image:
          "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 5,
    title: "EASELS/CANVAS STAND",
    description: "Sturdy easels and canvas stands",
    fullDescription:
      "Professional easels and canvas stands for studio and outdoor painting, available in various sizes and materials.",
    banners: [
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 51,
        title: "Studio Easels",
        description: "Heavy-duty studio easels",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 52,
        title: "Field Easels",
        description: "Portable outdoor easels",
        image:
          "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 53,
        title: "Table Easels",
        description: "Compact desktop easels",
        image:
          "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 6,
    title: "MEDIUM & VARNISH",
    description: "Painting mediums and protective varnishes",
    fullDescription:
      "Essential painting mediums, varnishes, and additives to enhance your artwork and provide long-lasting protection.",
    banners: [
      "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 61,
        title: "Acrylic Mediums",
        description: "Mediums for acrylic paints",
        image:
          "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 62,
        title: "Oil Mediums",
        description: "Mediums for oil paints",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 63,
        title: "Varnishes",
        description: "Protective coating varnishes",
        image:
          "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 7,
    title: "DECOUPAGE PAPER",
    description: "Decorative papers for decoupage art",
    fullDescription:
      "Beautiful decorative papers, napkins, and materials specifically designed for decoupage and mixed media projects.",
    banners: [
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 71,
        title: "Vintage Papers",
        description: "Classic vintage design papers",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 72,
        title: "Floral Papers",
        description: "Beautiful floral pattern papers",
        image:
          "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 73,
        title: "Modern Papers",
        description: "Contemporary design papers",
        image:
          "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 8,
    title: "STENCIL",
    description: "Precision stencils for detailed artwork",
    fullDescription:
      "High-quality stencils for creating precise patterns, letters, and designs in various artistic applications.",
    banners: [
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 81,
        title: "Letter Stencils",
        description: "Alphabet and number stencils",
        image:
          "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 82,
        title: "Pattern Stencils",
        description: "Decorative pattern stencils",
        image:
          "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 83,
        title: "Border Stencils",
        description: "Edge and border stencils",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 9,
    title: "SKETCH BOOKS",
    description: "Premium sketchbooks for drawing and planning",
    fullDescription:
      "Durable and high-quality sketchbooks with various paper textures and bindings for artists, designers, and students.",
    banners: [
      "https://images.pexels.com/photos/1051077/pexels-photo-1051077.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1047541/pexels-photo-1047541.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/185576/pexels-photo-185576.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [],
  },
  {
    id: 10,
    title: "MARKERS & PENS",
    description: "Art markers and pens for detailed work",
    fullDescription:
      "Wide range of professional markers and pens including alcohol-based, brush pens, and technical drawing pens for illustrations, calligraphy, and design work.",
    banners: [
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/256541/pexels-photo-256541.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/139764/pexels-photo-139764.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 101,
        title: "Alcohol Markers",
        description: "Blendable markers for vibrant illustrations",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 102,
        title: "Brush Pens",
        description: "Flexible tips for brush-style strokes",
        image:
          "https://images.pexels.com/photos/256541/pexels-photo-256541.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 103,
        title: "Fineliners",
        description: "Precision pens for outlines and details",
        image:
          "https://images.pexels.com/photos/139764/pexels-photo-139764.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
  {
    id: 11,
    title: "CRAFT TOOLS",
    description: "Essential tools for crafting and precision work",
    fullDescription:
      "A range of tools for artists and crafters including cutting tools, adhesives, rulers, and sculpting instruments for enhanced creative control.",
    banners: [
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1834653/pexels-photo-1834653.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/6365/tools-hammer-construction-iron.jpg?auto=compress&cs=tinysrgb&w=800",
    ],
    parent_category: null,
    subcategories: [
      {
        id: 111,
        title: "Cutting Tools",
        description: "Precision blades, scissors, and cutters",
        image:
          "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 112,
        title: "Adhesives",
        description: "Glues, tapes, and bonding agents",
        image:
          "https://images.pexels.com/photos/1834653/pexels-photo-1834653.jpeg?auto=compress&cs=tinysrgb&w=800",
      },
      {
        id: 113,
        title: "Measuring Tools",
        description: "Rulers, compasses, and grids",
        image:
          "https://images.pexels.com/photos/6365/tools-hammer-construction-iron.jpg?auto=compress&cs=tinysrgb&w=800",
      },
    ],
  },
];

export const products: Product[] = [
  // PAINTS category products
  {
    id: 1,
    name: "Professional Acrylic Paint Set",
    price: 2499,
    originalPrice: 3200,
    image:
      "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.8,
    reviews: 124,
    category: "PAINTS",
    badge: "Best Seller",
  },
  {
    id: 2,
    name: "Premium Oil Paint Collection",
    price: 3599,
    originalPrice: 4200,
    image:
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.9,
    reviews: 89,
    category: "PAINTS",
    badge: "Premium",
  },
  {
    id: 3,
    name: "Watercolor Paint Tubes",
    price: 1899,
    originalPrice: 2400,
    image:
      "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.7,
    reviews: 156,
    category: "PAINTS",
    badge: "Popular",
  },
  {
    id: 4,
    name: "Gouache Paint Set",
    price: 2299,
    originalPrice: 2800,
    image:
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.6,
    reviews: 67,
    category: "PAINTS",
  },
  {
    id: 5,
    name: "Tempera Paint Collection",
    price: 1599,
    originalPrice: 2000,
    image:
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.5,
    reviews: 78,
    category: "PAINTS",
  },

  // BRUSHES category products
  {
    id: 6,
    name: "Artist Brush Collection",
    price: 1899,
    originalPrice: 2400,
    image:
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.9,
    reviews: 89,
    category: "BRUSHES",
    badge: "Premium",
  },
  {
    id: 7,
    name: "Professional Flat Brushes",
    price: 1299,
    originalPrice: 1600,
    image:
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.8,
    reviews: 112,
    category: "BRUSHES",
    badge: "Best Seller",
  },
  {
    id: 8,
    name: "Round Detail Brushes",
    price: 999,
    originalPrice: 1200,
    image:
      "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.7,
    reviews: 95,
    category: "BRUSHES",
  },
  {
    id: 9,
    name: "Fine Liner Brushes",
    price: 799,
    originalPrice: 1000,
    image:
      "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.6,
    reviews: 73,
    category: "BRUSHES",
  },
  {
    id: 10,
    name: "Fan Texture Brushes",
    price: 1199,
    originalPrice: 1500,
    image:
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.5,
    reviews: 62,
    category: "BRUSHES",
  },

  // CANVASES category products
  {
    id: 11,
    name: "Stretched Canvas 16x20",
    price: 899,
    originalPrice: 1200,
    image:
      "https://images.pexels.com/photos/1143754/pexels-photo-1143754.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.7,
    reviews: 156,
    category: "CANVASES",
    badge: "Popular",
  },
  {
    id: 12,
    name: "Square Canvas Set",
    price: 1299,
    originalPrice: 1600,
    image:
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.8,
    reviews: 89,
    category: "CANVASES",
  },
  {
    id: 13,
    name: "Round Canvas Collection",
    price: 1499,
    originalPrice: 1800,
    image:
      "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.6,
    reviews: 67,
    category: "CANVASES",
  },
  {
    id: 14,
    name: "Heart Canvas Special",
    price: 799,
    originalPrice: 1000,
    image:
      "https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.5,
    reviews: 45,
    category: "CANVASES",
    badge: "Limited",
  },
  {
    id: 15,
    name: "Triangle Canvas Art",
    price: 699,
    originalPrice: 900,
    image:
      "https://images.pexels.com/photos/1143262/pexels-photo-1143262.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.4,
    reviews: 38,
    category: "CANVASES",
  },

  // COLOUR PALETTES category products
  {
    id: 16,
    name: "Wooden Mixing Palette",
    price: 599,
    originalPrice: 800,
    image:
      "https://images.pexels.com/photos/1194420/pexels-photo-1194420.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.6,
    reviews: 67,
    category: "COLOUR PALETTES",
    badge: "Eco-Friendly",
  },
  {
    id: 17,
    name: "Glass Palette Premium",
    price: 899,
    originalPrice: 1200,
    image:
      "https://images.pexels.com/photos/1047540/pexels-photo-1047540.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.7,
    reviews: 54,
    category: "COLOUR PALETTES",
  },
  {
    id: 18,
    name: "Paper Palette Pad",
    price: 299,
    originalPrice: 400,
    image:
      "https://images.pexels.com/photos/1570076/pexels-photo-1570076.jpeg?auto=compress&cs=tinysrgb&w=400",
    rating: 4.5,
    reviews: 89,
    category: "COLOUR PALETTES",
  },
];
