import { useId, useState, type ChangeEvent, type InputHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  multiline?: boolean;
  rows?: number;
}

const ALWAYS_FLOATED = new Set(["date", "time", "datetime-local"]);

export function TextField({ label, value, onChange, error, multiline = false, rows = 4, type = "text", className, ...rest }: TextFieldProps) {
  const id = useId();
  const [revealed, set_revealed] = useState(false);
  const is_password = type === "password";
  const picker = ALWAYS_FLOATED.has(type);
  const error_id = `${id}_error`;
  const common = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error_id,
    placeholder: " ",
  };
  const handle = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value);

  function open_picker(target: HTMLInputElement) {
    if (!picker) return;
    try {
      target.showPicker?.();
    } catch {}
  }

  return (
    <div className={["field", picker ? "field_picker" : "", className ?? ""].filter(Boolean).join(" ")}>
      <div className="field_box">
        {multiline ? (
          <textarea {...common} rows={rows} onChange={handle} className="field_input field_textarea" maxLength={rest.maxLength} required={rest.required} disabled={rest.disabled} />
        ) : (
          <input
            {...rest}
            {...common}
            type={is_password && revealed ? "text" : type}
            onChange={handle}
            onClick={(event) => open_picker(event.currentTarget)}
            className={["field_input", is_password || picker ? "field_input_icon" : ""].join(" ")}
          />
        )}
        <label htmlFor={id} className="field_label">{format_text(label)}</label>
        {is_password ? (
          <button
            type="button"
            className="field_action"
            onClick={() => set_revealed((current) => !current)}
            aria-label={revealed ? "Hide Password" : "Show Password"}
            title={revealed ? "Hide Password" : "Show Password"}
          >
            <Icon name={revealed ? "eye_off" : "eye"} size={18} />
          </button>
        ) : null}
        {picker ? (
          <span className="field_action field_action_static" aria-hidden="true">
            <Icon name={type === "time" ? "clock" : "calendar"} size={18} />
          </span>
        ) : null}
      </div>
      <p id={error_id} className="field_error" role={error ? "alert" : undefined}>{error ? format_text(error) : ""}</p>
    </div>
  );
}
