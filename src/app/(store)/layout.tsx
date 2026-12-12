import type { ReactNode } from "react";

import { auth } from "@/auth";
import { StoreHeader } from "@/components/store/store-header";

export default async function StoreLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const session = await auth();

  const name =
    session?.user?.name ??
    session?.user?.email ??
    undefined;

  return (
    <>
      <StoreHeader name={name} />
      {children}
    </>
  );
}