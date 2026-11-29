import { useRouter } from "next/router";
import { useEffect } from "react";
import { ErrorState } from "@/components/common/error_state";
import { Skeleton } from "@/components/common/skeleton";
import { ProfileHero } from "@/components/feature/profile_hero";
import { ProfileSections } from "@/components/feature/profile_sections";
import { AppLayout } from "@/layouts/app_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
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
      {profile.status === "loading" ? <Skeleton rows={5} /> : null}
      {profile.status === "error" ? <ErrorState message={profile.error?.message ?? ""} onRetry={profile.reload} /> : null}
      {data ? (
        <>
          <ProfileHero profile={data} on_changed={changed} />
          <ProfileSections profile={data} on_saved={profile.reload} />
        </>
      ) : null}
    </AppLayout>
  );
}
