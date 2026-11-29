import { APP_NAME } from "@/config/app_config";
import { Icon } from "@/components/common/icon";

const TOP_SLOTS = [
  { code: "C1-01", car: "info" },
  { code: "C1-02", car: null },
  { code: "C1-03", car: "success" },
  { code: "C1-04", car: null },
  { code: "C1-05", car: "warning" },
] as const;

const BOTTOM_SLOTS = [
  { code: "C1-06", car: null },
  { code: "C1-07", car: "accent" },
  { code: "C1-08", car: null },
  { code: "C1-09", car: "info" },
  { code: "C1-10", car: null },
] as const;

const FEATURES = [
  { icon: "grid", text: "A live board of every slot on every level" },
  { icon: "ticket", text: "Tickets at the entrance and payment at the exit" },
  { icon: "chart", text: "Income per floor and per vehicle type" },
] as const;

function Slot({ x, y, code, car, flip }: { x: number; y: number; code: string; car: string | null; flip: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className={car ? "lot_slot" : "lot_slot lot_slot_free"} width="84" height="150" rx="10" />
      {car ? (
        <g>
          <rect className={`lot_car lot_car_${car}`} x="14" y="18" width="56" height="114" rx="16" />
          <rect className="lot_glass" x="22" y={flip ? 92 : 36} width="40" height="26" rx="6" />
          <rect className="lot_glass" x="24" y={flip ? 40 : 98} width="36" height="18" rx="5" />
        </g>
      ) : (
        <text className="lot_free_mark" x="42" y="86" textAnchor="middle">P</text>
      )}
      <text className="lot_label" x="42" y={flip ? 15 : 143} textAnchor="middle">{code}</text>
    </g>
  );
}

export function LoginVisual() {
  return (
    <aside className="login_visual" aria-hidden="true">
      <div className="login_brand">
        <span className="login_brand_mark"><Icon name="car" size={24} /></span>
        <span className="login_brand_name">{APP_NAME}</span>
      </div>
      <svg className="lot_art" viewBox="0 0 560 560" role="presentation" focusable="false">
        <rect className="lot_ground" x="8" y="8" width="544" height="544" rx="28" />
        {TOP_SLOTS.map((slot, index) => <Slot key={slot.code} x={32 + index * 100} y={36} code={slot.code} car={slot.car} flip={false} />)}
        <rect className="lot_lane" x="8" y="208" width="544" height="144" />
        <line className="lot_dash" x1="24" y1="280" x2="536" y2="280" />
        <clipPath id="lot_lane_clip"><rect x="8" y="208" width="544" height="144" /></clipPath>
        <g clipPath="url(#lot_lane_clip)"><g className="lot_drive">
          <rect className="lot_car lot_car_accent" x="0" y="228" width="104" height="44" rx="14" />
          <rect className="lot_glass" x="62" y="236" width="26" height="28" rx="6" />
          <rect className="lot_glass" x="14" y="238" width="18" height="24" rx="5" />
        </g></g>
        <g className="lot_gate">
          <rect className="lot_gate_post" x="30" y="296" width="12" height="44" rx="4" />
          <rect className="lot_gate_arm" x="36" y="300" width="96" height="8" rx="4" />
        </g>
        {BOTTOM_SLOTS.map((slot, index) => <Slot key={slot.code} x={32 + index * 100} y={374} code={slot.code} car={slot.car} flip />)}
      </svg>
      <div className="login_pitch">
        <h2>Every slot, ticket and payment in one place.</h2>
        <ul className="plain_list login_features">
          {FEATURES.map((feature) => (
            <li key={feature.icon}><span className="login_feature_icon"><Icon name={feature.icon} size={18} /></span>{feature.text}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
