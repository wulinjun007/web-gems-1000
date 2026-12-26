"use client";

import type { ReactNode } from "react";
import { SitePreferences } from "@/components/SitePreferences";
import { V2Header } from "@/components/v2/V2Header";
import { V2Footer } from "@/components/v2/V2Footer";
import { V2ScrollIndicator } from "@/components/v2/V2ScrollIndicator";
import { V2FloatingActions } from "@/components/v2/V2FloatingActions";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <SitePreferences>
      <V2Header />
      <V2ScrollIndicator />
      {children}
      <V2FloatingActions />
      <V2Footer />
    </SitePreferences>
  );
}
