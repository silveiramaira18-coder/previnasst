import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  useNavigate,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { ModoVisitante } from "@/components/ModoVisitante";
import { CHAVE_VISITANTE } from "@/lib/visitante";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppSidebar } from "@/components/AppSidebar";
import { BotaoInstalarApp } from "@/components/BotaoInstalarApp";
import { StatusRede } from "@/components/StatusRede";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { IdiomaProvider } from "@/lib/i18n";
import { TemaProvider, useTema } from "@/lib/tema";
import { Moon, Sun, Menu } from "lucide-react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#0F172A" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "application-name", content: "Previna SST" },
      { name: "apple-mobile-web-app-title", content: "Previna SST" },
      { title: "Previna SST — Inspeções de Segurança do Trabalho" },
      {
        name: "description",
        content:
          "Previna SST: registre e acompanhe inspeções de segurança do trabalho em obras e empresas.",
      },
      { property: "og:title", content: "Previna SST — Inspeções de Segurança do Trabalho" },
      {
        property: "og:description",
        content:
          "Previna SST: registre e acompanhe inspeções de segurança do trabalho em obras e empresas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=Barlow:wght@400;500;600;700&display=swap",
      },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const [visitante, setVisitante] = useState(false);
  const [pronto, setPronto] = useState(false);
  useEffect(() => { setVisitante(sessionStorage.getItem(CHAVE_VISITANTE) === "1"); setPronto(true); }, []);
  if (!pronto) return <div className="grid min-h-screen place-items-center">Carregando Previna SST…</div>;
  if (visitante && pathname !== "/auth") return <TemaProvider><ModoVisitante pathname={pathname} /></TemaProvider>;

  if (pathname === "/auth" || pathname === "/convite" || pathname.startsWith("/resposta/")) {
    return (
      <QueryClientProvider client={queryClient}>
        <TemaProvider>
          <IdiomaProvider>
            <Outlet />
            <Toaster />
          </IdiomaProvider>
        </TemaProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TemaProvider>
      <IdiomaProvider>
      <AuthGate>
        <SidebarProvider>
          <div className="flex min-h-screen w-full bg-background">
            <AppSidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
                <SidebarTrigger className="size-10" aria-label="Abrir menu">
                  <Menu className="size-5" />
                </SidebarTrigger>
                <Link to="/" className="font-display text-base font-bold">
                  Previna SST
                </Link>
                <StatusRede />
                <BotaoInstalarApp />
                <BotaoTema />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => supabase.auth.signOut()}
                >
                  Sair
                </Button>
              </header>
              <main className="flex-1 p-4 sm:p-6 lg:p-8">
                {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
                <Outlet />
              </main>
            </div>
          </div>
        </SidebarProvider>
      </AuthGate>
      <Toaster />
      </IdiomaProvider>
      </TemaProvider>
    </QueryClientProvider>
  );
}

function BotaoTema() {
  const { tema, alternar } = useTema();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="ml-auto size-10"
      aria-label={tema === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
      onClick={alternar}
    >
      {tema === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
}

function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/auth" });
  }, [loading, session, navigate]);

  if (loading || !session) {
    return (
      <div className="grid min-h-screen w-full place-items-center bg-background">
        <p className="text-sm text-muted-foreground">Carregando Previna SST...</p>
      </div>
    );
  }

  return <>{children}</>;
}
