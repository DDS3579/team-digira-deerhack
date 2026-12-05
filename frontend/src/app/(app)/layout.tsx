import { cookies } from "next/headers";
import { AppNav } from "@/components/shared/AppNav";
import { AppTopbar } from "@/components/shared/AppTopbar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export default async function AppGroupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const sidebarCookie = cookieStore.get("sidebar_state")?.value;
  const defaultOpen = sidebarCookie !== undefined ? sidebarCookie === "true" : true;

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppNav />
      <SidebarInset className="bg-background print:m-0 print:rounded-none print:shadow-none print:bg-white">
        <AppTopbar />
        <main className="mx-auto w-full max-w-[96rem] flex-1 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8 print:max-w-none print:p-0">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
