import { useRouter } from "next/router";
import { useEffect } from "react";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { Skeleton } from "@/components/common/skeleton";
import { StatusTag } from "@/components/common/status_tag";
import { AvatarUploader } from "@/components/feature/avatar_uploader";
import { PasswordForm } from "@/components/feature/password_form";
import { ProfileForm } from "@/components/feature/profile_form";
import { AppLayout } from "@/layouts/app_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { full_name } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { Profile } from "@/types/models";

export default function ProfilePage() {
  const router = useRouter();
  const { refresh } = use_auth();
  const profile = use_async_data((signal) => api_get<{ profile: Profile }>("/profile", signal), []);
  const welcome = router.query.welcome === "1";
  const data = profile.data?.profile ?? null;

  useEffect(() => {
    if (data?.profile_complete && welcome) void router.replace("/events");
  }, [data, welcome, router]);

  function changed() {
    void refresh();
    profile.reload();
  }

  return (
    <AppLayout>
      <PageHead title="Profile" subtitle="Keep your details and photo current." />
      {profile.status === "loading" ? <Skeleton rows={5} /> : null}
      {profile.status === "error" ? <ErrorState message={profile.error?.message ?? ""} onRetry={profile.reload} /> : null}
      {data ? (
        <div className="profile_layout">
          <aside className="profile_side">
            <div className="card profile_card">
              <AvatarUploader user={data} on_changed={changed} />
              <div className="profile_identity">
                <h2>{full_name(data.first_name, data.last_name)}</h2>
                <p className="muted" title={data.email}>{data.email}</p>
                <StatusTag value={data.role} />
              </div>
            </div>
          </aside>
          <div className="profile_main">
            <ProfileForm key={`${data.first_name}_${data.email}`} profile={data} on_saved={profile.reload} />
            <PasswordForm />
          </div>
        </div>
      ) : null}
    </AppLayout>
  );
}
