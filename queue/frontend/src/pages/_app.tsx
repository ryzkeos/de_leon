import type { AppProps } from "next/app";
import Head from "next/head";
import { ToastProvider } from "@/components/common/toast";
import { AuthProvider } from "@/state/auth_context";
import { ThemeProvider } from "@/state/theme_context";
import "@/styles/tokens.css";
import "@/styles/global.css";
import "@/styles/components.css";
import "@/styles/pages.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Head>
            <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
            <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
            <title>Event Queue</title>
          </Head>
          <Component {...pageProps} />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
