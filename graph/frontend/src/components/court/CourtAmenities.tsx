import type { Amenity } from '../../types';
import { BalancedGrid } from '../ui/BalancedGrid';
import { Section } from '../ui/Section';
import { amenityLabel } from '../../lib/format';
import {
  FiActivity, FiAirplay, FiAward, FiBarChart2, FiCoffee, FiDroplet, FiGrid,
  FiKey, FiMapPin, FiShoppingBag, FiShoppingCart, FiSun, FiTarget, FiTool,
  FiUser, FiUsers, FiWifi, FiZap,
} from 'react-icons/fi';

interface CourtAmenitiesProps {
  amenities: Amenity[];
}

/** A distinct icon per amenity, with one shared fallback. */
const AMENITY_ICONS: Partial<Record<Amenity, React.ReactNode>> = {
  lights: <FiZap size={18} />,
  heating: <FiActivity size={18} />,
  air_conditioning: <FiAirplay size={18} />,
  changing_rooms: <FiUsers size={18} />,
  showers: <FiDroplet size={18} />,
  lockers: <FiKey size={18} />,
  parking: <FiMapPin size={18} />,
  water_fountain: <FiDroplet size={18} />,
  seating: <FiUser size={18} />,
  scoreboard: <FiBarChart2 size={18} />,
  net: <FiGrid size={18} />,
  hoops: <FiTarget size={18} />,
  goals: <FiTarget size={18} />,
  lines_marked: <FiTool size={18} />,
  equipment_rental: <FiShoppingBag size={18} />,
  coaching_available: <FiAward size={18} />,
  wifi: <FiWifi size={18} />,
  cafe: <FiCoffee size={18} />,
  pro_shop: <FiShoppingCart size={18} />,
};

export function CourtAmenities({ amenities }: CourtAmenitiesProps) {
  if (!amenities || amenities.length === 0) return null;

  return (
    <Section title="Amenities">
      <BalancedGrid as="ul" className="amenities-list" minRem={13} gapRem={0.5}>
        {amenities.map(amenity => (
          <li key={amenity} className="amenity-item">
            <span className="amenity-icon" aria-hidden="true">
              {AMENITY_ICONS[amenity] || <FiSun size={18} />}
            </span>
            <span>{amenityLabel(amenity)}</span>
          </li>
        ))}
      </BalancedGrid>
    </Section>
  );
}
