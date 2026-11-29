import { format_text } from "@/shared/utils/format_text";

export interface InfoItem {
  label: string;
  value: string | null | undefined;
  required?: boolean;
}

export function InfoList({ items }: { items: InfoItem[] }) {
  return (
    <dl className="info_list">
      {items.map((item) => {
        const empty = !item.value;
        return (
          <div key={item.label} className="info_row">
            <dt>{format_text(item.label)}</dt>
            <dd className={empty ? (item.required ? "info_missing" : "info_empty") : ""} title={item.value ?? undefined}>
              {empty ? (item.required ? "Required" : "Not Set") : item.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
