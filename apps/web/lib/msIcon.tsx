// Zamjena za Material Symbols: stara imena ikona (spremljena u bazi, npr. životne situacije) → Untitled UI ikone.
import { AlertCircle, AlertTriangle, Announcement01, ArrowRight, Building02, Building05, CloudLightning, Coins01, Compass03, CreditCard02, Droplets02, File06, HelpCircle, Mail01, Map01, Minimize01, Passport, Printer, Scales02, ShieldTick, ShoppingBag02, Thermometer02, Truck01, Waves, Zap, Home02, AlertOctagon, Sun, Globe04 } from '@untitledui/icons';

type Ic = React.FC<React.SVGProps<SVGSVGElement> & { size?: number }>;
const MAP: Record<string, Ic> = {
  help: HelpCircle, restaurant: Building02, bed: Home02, storefront: ShoppingBag02, payments: Coins01, tour: Compass03, factory: Building05,
  report: AlertCircle, gavel: Scales02, warning: AlertTriangle, eco: Globe04, water_drop: Droplets02, forest: Sun, description: File06,
  badge: Passport, local_shipping: Truck01, print: Printer, mail: Mail01, arrow_forward: ArrowRight, map: Map01,
  local_fire_department: Zap, thermostat: Thermometer02, landslide: AlertOctagon, campaign: Announcement01, water: Waves,
  close_fullscreen: Minimize01, thunderstorm: CloudLightning, verified_user: ShieldTick, emergency_home: AlertOctagon, credit_card: CreditCard02,
};
export const msIconOf = (name?: string | null): Ic => MAP[name ?? ''] ?? HelpCircle;
export function MsIcon({ name, size = 20, className = '', style }: { name?: string | null; size?: number; className?: string; style?: React.CSSProperties }) {
  const I = msIconOf(name);
  return <I size={size} className={`shrink-0 ${className}`} style={style} aria-hidden />;
}
