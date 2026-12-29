export type Category = "all" | "shalwar-kameez" | "overshirts" | "co-ords";

export interface Product {
  id: string;
  name: string;
  category: Exclude<Category, "all">;
  pricePkr: number;
  fabricNote: string;
}

export const PRODUCTS: Product[] = [];
