import { Category } from '../types/product';

// 1. Interfaz para los slides del carrusel (Necesaria para ImageCarousel.tsx)
export interface CarouselSlide {
    id: number;
    url: string;
    alt: string;
    name?: string;
    description?: string;
    imageUrl?: string; // Propiedades opcionales para compatibilidad con la tarjeta
    logoUrl?: string;
}

// 2. Datos del Carrusel (Necesarios para ImageCarousel.tsx)
export const carouselSlides: CarouselSlide[] = [
    {
        id: 1,
        url: "https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2",
        alt: "Netflix Background",
        name: "Netflix Premium",
        description: "Disfruta de tus series favoritas en 4K UHD sin interrupciones.",
        imageUrl: "https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
    },
    {
        id: 2,
        url: "https://images.pexels.com/photos/170034/pexels-photo-170034.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2",
        alt: "Music Background",
        name: "Spotify Duo",
        description: "Música sin anuncios para ti y tu pareja.",
        imageUrl: "https://images.pexels.com/photos/170034/pexels-photo-170034.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
    },
    {
        id: 3,
        url: "https://images.pexels.com/photos/1036808/pexels-photo-1036808.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2",
        alt: "Movies Background",
        name: "HBO Max",
        description: "Estrenos exclusivos y clásicos inolvidables.",
        imageUrl: "https://images.pexels.com/photos/1036808/pexels-photo-1036808.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
    }
];

// 3. Categorías (Mock data para UI)
export const categories: Category[] = [
    { id: 1, name: 'Netflix', logoUrl: 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2' },
    { id: 2, name: 'Spotify', logoUrl: 'https://images.pexels.com/photos/170034/pexels-photo-170034.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2' },
    { id: 3, name: 'Disney+', logoUrl: 'https://images.pexels.com/photos/1036808/pexels-photo-1036808.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2' },
    { id: 4, name: 'HBO Max', logoUrl: 'https://images.pexels.com/photos/1036808/pexels-photo-1036808.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2' },
];

// 4. Productos (Array vacío, se llenará desde el Backend)
export const subscriptions: any[] = [];