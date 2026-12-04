export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
  specs: string[];
  stock: number;
}

export const products: Product[] = [
  {
    id: "hp-pavilion-i5",
    name: "HP Pavilion Core i5 Laptop",
    price: 250000,
    category: "Laptops",
    image: "https://images.pexels.com/photos/12200696/pexels-photo-12200696.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    description: "Reliable work laptop with Intel Core i5, 8GB RAM, 512GB SSD. Perfect for office work and browsing.",
    specs: ["Intel Core i5", "8GB RAM", "512GB SSD", "15.6\" Display"],
    stock: 12,
  },
  {
    id: "samsung-galaxy-s21",
    name: "Samsung Galaxy S21",
    price: 180000,
    category: "Smartphones",
    image: "https://images.pexels.com/photos/9956763/pexels-photo-9956763.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    description: "Flagship Samsung phone with stunning camera, 5G connectivity, and all-day battery life.",
    specs: ["Snapdragon 888", "8GB RAM", "128GB Storage", "6.2\" AMOLED"],
    stock: 8,
  },
  {
    id: "macbook-air-m1",
    name: "MacBook Air M1",
    price: 520000,
    category: "Laptops",
    image: "https://images.pexels.com/photos/8346914/pexels-photo-8346914.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    description: "Apple's ultra-thin laptop with the revolutionary M1 chip. 18-hour battery life and silent operation.",
    specs: ["Apple M1 Chip", "8GB RAM", "256GB SSD", "13.3\" Retina"],
    stock: 5,
  },
  {
    id: "wireless-earbuds",
    name: "Wireless Bluetooth Earbuds",
    price: 25000,
    category: "Audio",
    image: "https://images.pexels.com/photos/4526407/pexels-photo-4526407.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
    description: "Premium wireless earbuds with noise cancellation, touch controls, and a compact charging case.",
    specs: ["Bluetooth 5.3", "Noise Cancelling", "30h Battery", "IPX5 Waterproof"],
    stock: 30,
  },
];

export function formatNaira(amount: number): string {
  return "₦" + amount.toLocaleString("en-NG");
}
