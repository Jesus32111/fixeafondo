export interface Product {
  id: number;
  name: string;
  platform: string;
  description: string;
  isRenewable: boolean;
  delivery: string;
  duration: string;
  type: string;
  priceStandard: number;
  pricePremium: number;
  priceRenewalStandard: number;
  priceRenewalPremium: number;
  imageUrl: string;
  images: string[];
  stock: number;
  provider: string;
  iconName: string;
  creatorUserId: number;
  isPublished: boolean;
  publicationEndDate: string | null;
  // 🟢 NUEVOS CAMPOS
  isBestSeller?: boolean;
  isOffer?: boolean;
  isTrending?: boolean; // Para el carrusel
}

export interface Category {
  id: number;
  name: string;
  logoUrl: string;
}