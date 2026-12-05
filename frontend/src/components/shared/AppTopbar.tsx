"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface Crumb {
  label: string;
  href?: string;
  mono?: boolean;
}

function buildBreadcrumbs(pathname: string): Crumb[] {
  if (pathname === "/dashboard") {
    return [{ label: "Overview" }];
  }
  if (pathname === "/batches") {
    return [{ label: "Batches" }];
  }
  if (pathname.startsWith("/batches/")) {
    const id = decodeURIComponent(pathname.slice("/batches/".length));
    return [
      { label: "Batches", href: "/batches" },
      { label: id, mono: true },
    ];
  }
  if (pathname.startsWith("/card/")) {
    const id = decodeURIComponent(pathname.slice("/card/".length));
    return [
      { label: "Batches", href: "/batches" },
      { label: id, href: `/batches/${encodeURIComponent(id)}`, mono: true },
      { label: "Passport" },
    ];
  }
  if (pathname === "/devices") {
    return [{ label: "Device Health" }];
  }
  if (pathname === "/quality") {
    return [{ label: "Quality Evidence" }];
  }
  if (pathname === "/business") {
    return [{ label: "Business" }, { label: "Overview" }];
  }
  if (pathname === "/business/batches") {
    return [{ label: "Business", href: "/business" }, { label: "Batch Register" }];
  }
  if (pathname.startsWith("/business/batches/")) {
    const id = decodeURIComponent(pathname.slice("/business/batches/".length));
    return [
      { label: "Business", href: "/business" },
      { label: "Batch Register", href: "/business/batches" },
      { label: id, mono: true },
    ];
  }
  if (pathname === "/business/pricing") {
    return [{ label: "Business", href: "/business" }, { label: "Pricing" }];
  }
  if (pathname === "/business/settings") {
    return [{ label: "Business", href: "/business" }, { label: "Settings" }];
  }
  return [{ label: "Alaichi" }];
}

export function AppTopbar() {
  const pathname = usePathname();
  const crumbs = buildBreadcrumbs(pathname);

  return (
    <header className="print:hidden sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-card/90 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <SidebarTrigger className="-ml-1 size-10 sm:size-8" />
            }
          />
          <TooltipContent side="bottom">
            <span>Toggle sidebar</span>
            <Kbd>Ctrl B</Kbd>
          </TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mr-1 h-4" />

        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap overflow-hidden">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1;
              return (
                <Fragment key={`${crumb.label}-${index}`}>
                  {index > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem className="min-w-0">
                    {isLast || !crumb.href ? (
                      <BreadcrumbPage
                        className={
                          crumb.mono
                            ? "truncate font-mono font-medium"
                            : "truncate font-medium"
                        }
                      >
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink
                        className={crumb.mono ? "truncate font-mono" : "truncate"}
                        render={<Link href={crumb.href} />}
                      >
                        {crumb.label}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <Tooltip>
        <TooltipTrigger
          render={
            <Badge variant="outline" className="cursor-help shrink-0">
              Advisory only
            </Badge>
          }
        />
        <TooltipContent side="bottom" align="end">
          Decision-support prototype. Not a certified kiln controller.
        </TooltipContent>
      </Tooltip>
    </header>
  );
}
