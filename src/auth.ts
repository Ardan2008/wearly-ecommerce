import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },

  providers: [
    Credentials({
      name: "Credentials",

      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "nama@email.com",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        const validated = loginSchema.safeParse(credentials);

        if (!validated.success) {
          return null;
        }

        const { email, password } = validated.data;

        const user = await prisma.user.findUnique({
          where: {
            email,
          },
          include: {
            role: {
              select: {
                name: true,
              },
            },
          },
        });

        if (!user || user.status !== "ACTIVE") {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          password,
          user.passwordHash,
        );

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: user.id.toString(),
          name: user.name,
          email: user.email,
          role: user.role.name as "OWNER" | "ADMIN" | "CUSTOMER",
          mustChangePassword: user.mustChangePassword,
          isAccountActive: user.status === "ACTIVE",
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.mustChangePassword = user.mustChangePassword;
        token.isAccountActive = user.isAccountActive;
      }

      if (typeof token.id === "string") {
        const currentUser = await prisma.user.findUnique({
          where: {
            id: BigInt(token.id),
          },
          select: {
            status: true,
            mustChangePassword: true,
          },
        });

        token.isAccountActive = currentUser?.status === "ACTIVE";

        if (currentUser && token.role === "ADMIN") {
          token.mustChangePassword =
            currentUser.mustChangePassword;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        if (typeof token.id === "string") {
          session.user.id = token.id;
        }

        if (
          token.role === "OWNER" ||
          token.role === "ADMIN" ||
          token.role === "CUSTOMER"
        ) {
          session.user.role = token.role;
        }

        session.user.mustChangePassword =
          token.mustChangePassword === true;

        session.user.isAccountActive =
          token.isAccountActive === true;
      }

      return session;
    },
  },
});
