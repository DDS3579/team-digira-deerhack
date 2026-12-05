"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Briefcase,
  Calculator,
  ClipboardList,
  Cpu,
  Layers,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

const MONITOR_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: Activity },
  { href: "/devices", label: "Device Health", icon: Cpu },
];

const RECORD_ITEMS = [
  { href: "/batches", label: "Batches", icon: Layers },
  { href: "/quality", label: "Quality Evidence", icon: ShieldCheck },
];

const BUSINESS_ITEMS = [
  { href: "/business", label: "Business Overview", icon: Briefcase, exact: true },
  { href: "/business/batches", label: "Batch Register", icon: ClipboardList, exact: false },
  { href: "/business/pricing", label: "Pricing", icon: Calculator, exact: true },
  { href: "/business/settings", label: "Settings", icon: Settings, exact: true },
];

export function AppNav() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  function isRouteActive(href: string, exact = false) {
    if (exact) return pathname === href;
    if (href === "/batches") {
      return (
        pathname === "/batches" ||
        pathname.startsWith("/batches/") ||
        pathname.startsWith("/card/")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <Sidebar variant="inset" collapsible="icon" className="print:hidden">
      <SidebarHeader className="h-14 justify-center px-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="Alaichi Kiln Monitor"
              render={
                <Link href="/dashboard" onClick={() => setOpenMobile(false)} />
              }
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground font-semibold">
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3c4.5 3.5 6 7 6 10a6 6 0 1 1-12 0c0-3 1.5-6.5 6-10Z" />
                  <path d="M12 9v8" />
                </svg>
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Alaichi</span>
                <span className="truncate text-xs text-sidebar-foreground/70">
                  Kiln monitor
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Monitor</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {MONITOR_ITEMS.map((item) => {
                const active = isRouteActive(item.href);
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      className={
                        active
                          ? "h-9 border-l-2 border-sidebar-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                          : "h-9 text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                      }
                      render={
                        <Link
                          href={item.href}
                          onClick={() => setOpenMobile(false)}
                        />
                      }
                    >
                      <Icon
                        className={
                          active ? "size-4 text-sidebar-primary" : "size-4"
                        }
                      />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Records</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {RECORD_ITEMS.map((item) => {
                const active = isRouteActive(item.href);
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      className={
                        active
                          ? "h-9 border-l-2 border-sidebar-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                          : "h-9 text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                      }
                      render={
                        <Link
                          href={item.href}
                          onClick={() => setOpenMobile(false)}
                        />
                      }
                    >
                      <Icon
                        className={
                          active ? "size-4 text-sidebar-primary" : "size-4"
                        }
                      />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Business</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {BUSINESS_ITEMS.map((item) => {
                const active = isRouteActive(item.href, item.exact);
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      className={
                        active
                          ? "h-9 border-l-2 border-sidebar-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                          : "h-9 text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                      }
                      render={
                        <Link
                          href={item.href}
                          onClick={() => setOpenMobile(false)}
                        />
                      }
                    >
                      <Icon
                        className={
                          active ? "size-4 text-sidebar-primary" : "size-4"
                        }
                      />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-2">
        <LogoutButton />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
