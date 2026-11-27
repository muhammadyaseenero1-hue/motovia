export const carCategories = [
  "Sedans",
  "SUVs",
  "Hatchbacks",
  "Electric Cars",
  "Sports Cars",
] as const;

export type CarCategory = (typeof carCategories)[number];
export type FuelType = "Petrol" | "Diesel" | "Hybrid" | "Hybrid Petrol" | "Mild Hybrid Petrol" | "Electric";
export type AvailabilityStatus = "Available" | "On request" | "Unavailable" | "Pending verification";

export type Car = {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  image: string;
  category: CarCategory;
  fuelType: FuelType;
  transmission: string;
  seats: number;
  price: number;
  availability: AvailabilityStatus;
  description: string;
  rating?: string;
  badge?: string;
};

export const cars: Car[] = [
  {
    id: "CAR002",
    name: "Toyota Fortuner",
    brand: "Toyota",
    model: "Fortuner Legender",
    year: 2024,
    image: "https://commons.wikimedia.org/wiki/Special:Redirect/file/2020_Toyota_Fortuner_2.4V.jpg?width=1200",
    category: "SUVs",
    fuelType: "Diesel",
    transmission: "Automatic",
    seats: 7,
    price: 6500,
    availability: "Available",
    description: "A capable seven-seater SUV built for family trips, airport runs, and long highway drives.",
  },
  {
    id: "CAR003",
    name: "BMW 5 Series",
    brand: "BMW",
    model: "530d",
    year: 2023,
    image: "https://images.unsplash.com/photo-1749393900024-81865809b4a2?auto=format&fit=crop&w=1200&q=85",
    category: "Sedans",
    fuelType: "Diesel",
    transmission: "Automatic",
    seats: 5,
    price: 8500,
    availability: "Available",
    description: "A refined executive sedan with a composed ride, premium cabin, and strong diesel performance.",
  },
  {
    id: "CAR004",
    name: "Honda City",
    brand: "Honda",
    model: "City ZX",
    year: 2022,
    image: "https://images.unsplash.com/photo-1582639510494-c80b5de9f148?auto=format&fit=crop&w=1200&q=85",
    category: "Sedans",
    fuelType: "Petrol",
    transmission: "Manual",
    seats: 5,
    price: 2500,
    availability: "Available",
    description: "A practical, fuel-efficient sedan with a roomy cabin and easy everyday driving.",
  },
  {
    id: "CAR005",
    name: "Maruti Swift",
    brand: "Maruti",
    model: "Swift VXI",
    year: 2023,
    image: "https://images.unsplash.com/photo-1663852397535-18292e115327?auto=format&fit=crop&w=1200&q=85",
    category: "Hatchbacks",
    fuelType: "Petrol",
    transmission: "Manual",
    seats: 5,
    price: 1500,
    availability: "Available",
    description: "A compact, easy-to-park hatchback that makes city driving simple and affordable.",
  },
  {
    id: "CAR006",
    name: "Mercedes Benz C-Class",
    brand: "Mercedes",
    model: "C-Class",
    year: 2024,
    image: "https://images.unsplash.com/photo-1598551292182-1df7b0c7504c?auto=format&fit=crop&w=1200&q=85",
    category: "Sedans",
    fuelType: "Petrol",
    transmission: "Automatic",
    seats: 5,
    price: 9000,
    availability: "Available",
    description: "A polished luxury sedan with a refined interior, smooth automatic drive, and premium comfort.",
  },
  {
    id: "CAR007",
    name: "Mahindra XUV701",
    brand: "Mahindra",
    model: "XUV700 AX7",
    year: 2023,
    image: "https://commons.wikimedia.org/wiki/Special:Redirect/file/2021_Mahindra_XUV700_2.2_AX7_(India)_front_view.png?width=1200",
    category: "SUVs",
    fuelType: "Diesel",
    transmission: "Automatic",
    seats: 7,
    price: 4000,
    availability: "Available",
    description: "A spacious seven-seater SUV with strong performance and features for every kind of trip.",
  },
  {
    id: "CAR008",
    name: "Tata Nexon EV",
    brand: "Tata",
    model: "Nexon EV",
    year: 2024,
    image: "https://commons.wikimedia.org/wiki/Special:Redirect/file/2020_Tata_Nexon_EV_(India)_front_view.png?width=1200",
    category: "Electric Cars",
    fuelType: "Electric",
    transmission: "Automatic",
    seats: 5,
    price: 3000,
    availability: "Available",
    description: "A quiet electric SUV with instant response, low running costs, and a comfortable cabin.",
  },
  {
    id: "CAR009",
    name: "Ford Mustang",
    brand: "Ford",
    model: "Mustang GT",
    year: 2022,
    image: "https://images.unsplash.com/photo-1494905998402-395d579af36f?auto=format&fit=crop&w=1200&q=85",
    category: "Sports Cars",
    fuelType: "Petrol",
    transmission: "Automatic",
    seats: 4,
    price: 12000,
    availability: "Available",
    description: "An iconic sports coupe with a distinctive presence and an engaging drive.",
  },
];

export const money = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
