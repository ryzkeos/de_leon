import { useEffect, useState } from "react";
import { Button } from "@/components/common/button";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { Skeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AppLayout } from "@/layouts/app_layout";
import { api_get, api_put } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import type { SettingsInfo } from "@/types/models";

export default function AdminSettingsPage() {
  const toast = use_toast();
  const settings = use_async_data((signal) => api_get<{ settings: SettingsInfo }>("/settings", signal), []);
  const [total, set_total] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  useEffect(() => {
    if (settings.data) set_total(String(settings.data.settings.total_booths));
  }, [settings.data]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    try {
      await api_put("/settings", { total_booths: total === "" ? undefined : Number(total) });
      toast("Settings saved.");
      settings.reload();
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  const info = settings.data?.settings;

  return (
    <AppLayout roles={["admin"]}>
      <PageHead title="Settings" subtitle="Set how many booths can be shared across events." />
      {settings.status === "loading" ? <Skeleton rows={3} /> : null}
      {settings.status === "error" ? <ErrorState message={settings.error?.message ?? ""} onRetry={settings.reload} /> : null}
      {info ? (
        <>
          <div className="stat_grid">
            <div className="stat_card"><span className="muted">{format_text("Total Booths")}</span><span className="stat_value">{info.total_booths}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Given To Events")}</span><span className="stat_value">{info.allocated_booths}</span></div>
            <div className="stat_card"><span className="muted">{format_text("Free Booths")}</span><span className="stat_value">{info.free_booths}</span></div>
          </div>
          <form className="card" onSubmit={(event) => void submit(event)} noValidate>
            <SectionHead title="Booth Pool" />
            <TextField label="Total Booths" type="number" inputMode="numeric" value={total} onChange={set_total} error={errors.total_booths} />
            <div className="button_row"><Button type="submit" variant="primary" loading={busy}>Save Changes</Button></div>
          </form>
        </>
      ) : null}
    </AppLayout>
  );
}
