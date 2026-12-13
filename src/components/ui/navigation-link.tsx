"use client";

import NextLink, { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import type { ComponentPropsWithoutRef } from "react";
import { BrandLoader } from "./brand-loader";

export function NavigationLoader() {
  return createPortal(
    <BrandLoader className="navigation-loader" size="md" label="Loading page…" withCaption={false} />,
    document.body,
  );
}

function LinkProgress() {
  const { pending } = useLinkStatus();
  return pending ? <NavigationLoader /> : null;
}

export default function NavigationLink({ children, ...props }: ComponentPropsWithoutRef<typeof NextLink>) {
  return <NextLink {...props}>{children}<LinkProgress /></NextLink>;
}
