import { Clapperboard, Github, Twitter, Linkedin, Mail, Phone } from 'lucide-react';

// Componente auxiliar para enlaces con efecto hover de neón
const FooterLink = ({ href, children }: { href: string, children: React.ReactNode }) => (
  <a 
    href={href} 
    className="text-textSecondary text-sm hover:text-primary transition-colors duration-300 relative group inline-block"
  >
    {children}
    {/* Subtle underline glow on hover */}
    <span className="absolute left-0 bottom-0 h-[1px] w-0 bg-primary transition-all duration-300 group-hover:w-full group-hover:shadow-[0_0_5px_rgba(158,127,255,0.8)]"></span>
  </a>
);

export const Footer = () => {
  // Data structure for links
  const linkSections = [
    {
      title: "Productos",
      links: [
        { name: "Películas", href: "#" },
        { name: "Series", href: "#" },
        { name: "Planes Premium", href: "#" },
        { name: "Novedades", href: "#" },
      ],
    },
    {
      title: "Compañía",
      links: [
        { name: "Sobre Nosotros", href: "#" },
        { name: "Carreras", href: "#" },
        { name: "Prensa", href: "#" },
        { name: "Blog", href: "#" },
      ],
    },
    {
      title: "Soporte",
      links: [
        { name: "Contacto", href: "#" },
        { name: "FAQ", href: "#" },
        { name: "Términos de Servicio", href: "#" },
        { name: "Política de Privacidad", href: "#" },
      ],
    },
  ];

  return (
    <footer className="footer-texture relative overflow-hidden pt-4">
      {/* Decorative Top Glow Divider */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-primary/50 shadow-[0_0_15px_rgba(158,127,255,0.7)]"></div>

      <div className="container mx-auto px-4 py-10">
        
        {/* 1. Top Section: Logo, Description, and Links */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 border-b border-border pb-10 mb-10">
          
          {/* Brand Info */}
          <div className="md:col-span-1">
            <div className="flex items-center space-x-3 mb-4">
              <Clapperboard className="w-8 h-8 text-primary text-neon-primary" />
              <span className="text-3xl font-extrabold text-text text-neon-primary">MeluStreaming</span>
            </div>
            <p className="text-textSecondary text-sm max-w-xs">
              Tu portal definitivo para entretenimiento de alta calidad. Descubre un universo de películas y series sin límites.
            </p>
            
            {/* Contact Info */}
            <div className="mt-6 space-y-2">
                <div className="flex items-center text-textSecondary text-sm hover:text-text transition-colors">
                    <Mail className="w-4 h-4 mr-2 text-secondary" />
                    <span>support@melustreaming.com</span>
                </div>
                <div className="flex items-center text-textSecondary text-sm hover:text-text transition-colors">
                    <Phone className="w-4 h-4 mr-2 text-secondary" />
                    <span>+1 (555) 123-4567</span>
                </div>
            </div>
          </div>

          {/* Navigation Links Grid */}
          <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {linkSections.map((section) => (
              <div key={section.title}>
                <h4 className="text-lg font-bold text-text mb-4 border-b border-primary/30 inline-block pb-1">
                  {section.title}
                </h4>
                <ul className="space-y-3">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <FooterLink href={link.href}>{link.name}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Bottom Section: Copyright and Socials */}
        <div className="flex flex-col md:flex-row justify-between items-center space-y-6 md:space-y-0">
          
          <p className="text-textSecondary text-sm text-center order-2 md:order-1">
            © 2025 MeluStreaming. Todos los derechos reservados. Diseñado por Bolt.
          </p>
          
          {/* Social Media Icons with Enhanced Glow Hover */}
          <div className="flex items-center space-x-6 order-1 md:order-2">
            {['Twitter', 'Github', 'Linkedin'].map((platform) => {
              const Icon = platform === 'Twitter' ? Twitter : platform === 'Github' ? Github : Linkedin;
              return (
                <a 
                  key={platform}
                  href="#" 
                  aria-label={`MeluStreaming en ${platform}`}
                  className="text-textSecondary hover:text-primary transition-all duration-300 transform hover:scale-125 p-1 rounded-full hover:shadow-lg hover:shadow-primary/50"
                >
                  <Icon className="w-6 h-6" />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
};
