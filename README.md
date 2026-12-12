# WEARLY – Fashion E-Commerce

**WEARLY** is a single-brand fashion e-commerce website developed to provide a convenient online shopping experience for **Male, Female, and Kids** collections.

WEARLY focuses on selling its own fashion products, including clothing, footwear, and accessories, under the WEARLY brand.

This project is developed as part of the **Uji Kompetensi Keahlian (UKK)** for the Software Engineering (Rekayasa Perangkat Lunak) program.

## Overview

WEARLY aims to provide an integrated online shopping platform with dedicated interfaces and functionalities for three user roles:

- **Owner** – Oversees business operations, manages administrators, and monitors store performance.
- **Admin** – Manages products, categories, inventory, orders, promotions, and other store operations.
- **Customer** – Browses fashion collections, manages shopping carts, places orders, and tracks purchases.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack web framework |
| TypeScript | Type-safe development |
| React | User interface library |
| Tailwind CSS | CSS utility framework |
| shadcn/ui | UI component library |
| MySQL / MariaDB | Relational database |
| Prisma ORM | Database access and management |
| Auth.js | Authentication and session management |
| XAMPP | Local database environment |
| Git & GitHub | Version control |

## Main Features

The project includes the following features and planned functionalities:

- **Authentication & Authorization** – User authentication and role-based access control.
- **Product Management** – Manage fashion products, categories, variants, and product status.
- **Product Catalog** – Browse Male, Female, and Kids fashion collections.
- **Shopping Cart** – Manage selected products before checkout.
- **Wishlist** – Save favorite products.
- **Checkout & Payment** – Process orders and manage payments.
- **Order Management** – Manage and track customer orders.
- **Voucher & Promotions** – Manage discounts and promotional offers.
- **Reviews & Ratings** – Allow customers to review purchased products.
- **Dashboard & Reports** – Monitor store operations and sales performance.

> Features are being implemented progressively. Some functionalities are still under development.

## Getting Started

Follow these steps to run the project locally.

### Prerequisites

Make sure the following tools are installed:

- [Node.js](https://nodejs.org/)
- [XAMPP](https://www.apachefriends.org/)
- [Git](https://git-scm.com/)
- [Visual Studio Code](https://code.visualstudio.com/)

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/Ardan2008/wearly-ecommerce.git
```

**2. Navigate to the project directory**

```bash
cd wearly-ecommerce
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure the database**

- Open XAMPP Control Panel.
- Start MySQL.
- Open phpMyAdmin at `http://localhost/phpmyadmin`.
- Create a database named `wearly_db`.

**5. Configure environment variables**

Create a `.env` file in the project root and configure the database connection:

```env
DATABASE_URL="mysql://root:@localhost:3308/wearly_db"
```

Adjust the database username, password, and port according to your local configuration.

**6. Generate Prisma Client**

```bash
npx prisma generate
```

**7. Run database migrations**

```bash
npx prisma migrate dev
```

**8. Start the development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Status

**In Development**

WEARLY is currently under development. Features, database structures, and user interfaces are being implemented and refined progressively.

## Project Purpose

This project is developed for educational purposes as part of the Software Engineering (Rekayasa Perangkat Lunak) competency assessment.

---

**WEARLY – Fashion for Every Generation.**