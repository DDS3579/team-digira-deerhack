"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Cpu, Flame, Layers, ShieldCheck } from "lucide-react";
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
  SidebarSeparator,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: Activity },
  { href: "/batches", label: "Batches", icon: Layers },
  { href: "/devices", label: "Device Health", icon: Cpu },
  { href: "/quality", label: "Quality Evidence", icon: ShieldCheck },
];

const BAND_LEGEND = [
  { label: "Low (<45°C)", dot: "bg-amber-400" },
  { label: "Main (45–55°C)", dot: "bg-emerald-500" },
  { label: "Final (55–65°C)", dot: "bg-amber-600" },
  { label: "Over (>65°C)", dot: "bg-red-500" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" className="print:hidden">
      <SidebarHeader className="h-14 justify-center border-b px-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              aria-label="Alaichi Kiln Monitor"
              title="Alaichi Kiln Monitor"
              render={<Link href="/dashboard" />}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <Flame className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Alaichi</span>
                <span className="truncate text-xs text-muted-foreground">
                  Kiln Monitor
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Monitoring</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      aria-label={item.label}
                      title={item.label}
                      render={<Link href={item.href} />}
                    >
                      <Icon className="size-4" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Demo Process Profile</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="space-y-2 px-2 py-1 text-xs text-muted-foreground">
              {BAND_LEGEND.map((band) => (
                <div key={band.label} className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${band.dot}`} />
                  <span>{band.label}</span>
                </div>
              ))}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t p-3 space-y-3 group-data-[collapsible=icon]:hidden">
        <LogoutButton />
        <p className="text-[11px] leading-snug text-muted-foreground">
          Decision-support prototype. Not a certified kiln controller.
        </p>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
