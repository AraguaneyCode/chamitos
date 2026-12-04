import {
  CreditCard,
  FileText,
  Home,
  Instagram,
  LayoutGrid,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  PanelBottom,
  Settings,
  Shirt,
  ShoppingBag,
  Store,
  Tags,
  Truck,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  ownerOnly?: boolean;
  badge?: "newOrders";
};
export type NavGroup = { title: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    title: "Tienda",
    items: [
      { to: "/admin", label: "Resumen", icon: LayoutGrid },
      { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingBag, badge: "newOrders" },
      { to: "/admin/productos", label: "Productos", icon: Shirt },
      { to: "/admin/catalogo", label: "Categorías y edades", icon: Tags },
    ],
  },
  {
    title: "Sitio",
    items: [
      { to: "/admin/sitio/inicio", label: "Inicio", icon: Home },
      { to: "/admin/sitio/paginas", label: "Páginas", icon: FileText },
      { to: "/admin/sitio/resenas", label: "Reseñas", icon: MessageSquareQuote },
      { to: "/admin/sitio/instagram", label: "Instagram", icon: Instagram },
      { to: "/admin/sitio/pie", label: "Pie de página", icon: PanelBottom },
    ],
  },
  {
    title: "Ajustes",
    items: [
      { to: "/admin/ajustes/general", label: "General", icon: Store },
      { to: "/admin/ajustes/whatsapp", label: "WhatsApp", icon: MessageCircle },
      { to: "/admin/ajustes/entrega", label: "Entrega", icon: Truck },
      { to: "/admin/ajustes/pago", label: "Pago", icon: CreditCard },
      { to: "/admin/ajustes/usuarios", label: "Usuarios", icon: Users, ownerOnly: true },
      { to: "/admin/ajustes/suscriptores", label: "Suscriptores", icon: Mail },
      { to: "/admin/ajustes/cuenta", label: "Mi cuenta", icon: UserCircle },
    ],
  },
];

/** Phone tab bar: top-level destinations only (HIG: few tabs, tabs navigate). */
export const TABS: NavItem[] = [
  { to: "/admin", label: "Resumen", icon: LayoutGrid },
  { to: "/admin/pedidos", label: "Pedidos", icon: ShoppingBag, badge: "newOrders" },
  { to: "/admin/productos", label: "Productos", icon: Shirt },
  { to: "/admin/sitio", label: "Sitio", icon: Home },
  { to: "/admin/ajustes", label: "Ajustes", icon: Settings },
];

export function isActive(pathname: string, to: string): boolean {
  if (to === "/admin") return pathname === "/admin" || pathname === "/admin/";
  return pathname === to || pathname.startsWith(`${to}/`);
}
