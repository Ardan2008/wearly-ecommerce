import type { DefaultSession } from "next-auth";

type UserRole = "OWNER" | "ADMIN" | "CUSTOMER";

declare module "next-auth" {
  interface User {
    role: UserRole;
    mustChangePassword: boolean;
    isAccountActive: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
      mustChangePassword: boolean;
      isAccountActive: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: UserRole;
    mustChangePassword?: boolean;
    isAccountActive?: boolean;
  }
}
