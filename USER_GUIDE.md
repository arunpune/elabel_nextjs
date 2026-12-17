# Open E-Label — Complete User Guide

Welcome to **Open E-Label**, the Wine Label & EU Digital Product Passport (DPP) Management System. This guide explains every feature in the application and shows how to quickly test the full system using the included demo products file.

---

## Quick Links & Demo Files in This Repository

| Resource | Location in Repository | Purpose |
|---|---|---|
| **Demo Products Spreadsheet (Full + Images)** | [`demo-products.xlsx`](./demo-products.xlsx) | 10 complete authentic wines with **all fields, ingredients, nutrition, GPS coordinates, and embedded bottle images** ready to import into any account. |
| **Simple CSV Template** | [`sample_products_import.csv`](./sample_products_import.csv) | Lightweight 10-row CSV template for quick text-only imports. |
| **Demo Account (Pre-seeded)** | Login page (`/login`) | Email: `admin@gmail.com` · Password: `Admin@123` |

> **How to download `demo-products.xlsx` from GitHub:**  
> Click [`demo-products.xlsx`](./demo-products.xlsx) in the repository file list, then click **Download raw file** (or the download icon at the top right of the file preview).

---

## 1. Accounts, Registration & Private Inventory

Each registered email account has its **own isolated inventory** — you can only view, edit, export, and delete products and ingredients created under your own account.

### Registering a New Account
1. Click **Log in** in the top navigation bar, then click **Register** (`/register`).
2. Enter your **Email** and a strong **Password** (minimum 8 characters with uppercase, lowercase, number, and special character).
3. Click **Create Account**.
4. Open the confirmation email from **Supabase Auth** and click **Confirm email address** — it verifies your account and redirects you directly back to the website you registered from.

### Logging In & Password Reset
* Use **Log in** (`/login`) with your confirmed email and password.
* Use **Forgot password?** on the login screen to receive a password reset link that brings you back to `/reset-password`.

---

## 2. Products Dashboard (`/products`)

Once signed in, you land on the **Products** dashboard:

* **Top Action Bar:**
  * **New product** — Opens the product creation form (`/products/create`).
  * **Import Excel / CSV** — Bulk-imports products (`.xlsx`, `.xls`, or `.csv`), automatically recreating linked ingredients and restoring product images.
  * **Export Excel** — Downloads `products.xlsx` containing all 44+ product fields, linked ingredients (plus an `Ingredients` sheet), image URLs, and **embedded bottle thumbnails**.
  * **Export CSV** — Downloads `products.csv` containing all product fields, ingredients metadata, and image URLs.
* **Search:** Filter products live by **Name**, **Brand**, or **SKU**.
* **Page Segmentation (Top & Bottom Pagination):**  
  Both above and below the products table, use the pagination bar to switch between **5, 10, 20, or 50** items per page and navigate pages using page numbers or **Previous / Next**.
* **Row Actions (`⋮` menu):**
  * **Details and label** — Opens the full product detail view and printable SVG back label.
  * **Preview** — Opens a quick modal showing bottle image, ingredients, nutrition, FBO, and manufacturing map link.
  * **Public passport** — Opens the live unauthenticated shopper webpage (`/qr/product/:id`) in a new tab.
  * **Download QR (PNG)** — Downloads a high-resolution QR code image.
  * **Duplicate / Edit / Delete** — Clone, update, or remove your product.

---

## 3. Creating or Editing a Product (`/products/create`)

Every product uses **EU / European conventions** (including `ml` volume formatting across the dashboard, detail view, public passport, and printed label):

### A. Product Information
* **Product Name \*** *(required)* — Bottle name without vintage (e.g., `Clos des Vignes Rouge`).
* **Brand** — Producer or estate brand (e.g., `Domaine Laurent`).
* **Net Volume (ml)** — Enter the volume in millilitres (e.g., `750` or `750 ml`). The app automatically displays `ml` consistently everywhere.

### B. Wine Details
* **Vintage** (e.g., `2022`), **Wine Type** (`Red Wine`, `White Wine`, `Rosé`, `Champagne`, `Sparkling`), **Sugar Content** (`Dry`, `Brut`), **Appellation** (`Bordeaux AOC`), and **Alcohol Content** (`13.5%`).

### C. Ingredients & Packaging Gases
* Tick ingredients from your library **in the exact order they should appear on the label**.
* Ingredients marked with allergens (such as *Sulphites*) are automatically printed in **bold** per EU Regulation 1169/2011.
* Choose an optional **Packaging Gases** statement (*Bottled in a protective atmosphere* / *Bottling may happen in a protective atmosphere*).

### D. Nutrition Information (per 100 ml)
* Enter **Portion Size** (`100 ml`) and **Energy (kcal)** — **Energy (kJ)** is calculated automatically (`kcal × 4.184`).
* Fill **Fat**, **Carbohydrates**, **Saturates**, **Sugar**, **Protein**, and **Salt** in grams (`g`).

### E. Responsible Consumption & EU Certifications
* Toggle standard bottle pictograms: **Pregnancy warning**, **Below legal age (18+)**, and **Do not drink and drive**.
* Toggle EU certifications: **Organic**, **Vegetarian**, and **Vegan**.

### F. Manufacturing Location Details (European Address & GPS)
You can fill the winery/production facility location in three ways:
1. **Auto-fetch location button (top right of card):** Detects your current browser GPS (or falls back to IP location), clears the search box, and fills GPS coordinates plus European address fields.
2. **Coordinate Search + GPS Coordinates panel:**
   * Type an address, estate name, or postal code (e.g., `33000 Bordeaux, France`) and click **Find coordinates** (or press `Enter`).
   * Both the **GPS coordinates (`Latitude` / `Longitude`)** right below it **and** all **6 address text boxes** (`Facility / Estate Name`, `Street Address`, `Postal Code`, `City / Town`, `Region / Department`, `Country`) update automatically from the searched place.
   * Click **Preview on Map** to verify the pin on Google Maps.
3. **Manual entry:** Edit any address box or `Latitude` / `Longitude` field directly.

### G. Food Business Operator (FBO) & Logistics
* Select **Operator Type** (`Producer`, `Bottler`, `Producer and Bottler`, `Packager`, `Importer`, `Vendor`), **Operator Name** (`Domaine Laurent SARL`), **Operator Address** (`12 Chemin des Vignes, 33000 Bordeaux, France`), and **Additional Operator Information** (such as EU VAT number).
* Under **Logistics**, set **Country of Origin** (`France`), **SKU** (`BDX-2022-750`), and **EAN/GTIN** (`3760123456789`).

### H. Portability Links & Product Image Upload
* **Automatic DPP QR Code:** Generated automatically upon saving — no external link is needed.
* **Optional External / Redirect Links:** Only needed if you want to reference an old short link or forward scans to another site.
* **Product Image:** Click the highlighted **`Choose product image`** button (JPG, PNG, or WEBP up to 5 MB). A preview thumbnail appears immediately once uploaded.
* Click **`Create product`** (or **`Save changes`** when editing) at the bottom right.

---

## 4. Ingredients Library (`/ingredients`)

1. Click **Ingredients** in the top navigation bar.
2. Click **`+ New ingredient`** to add an ingredient with:
   * **Name** (e.g., `Sulphites`)
   * **Category** (`Preservative`, `Acidity regulator`, `Stabiliser`, `Fruit`, etc.)
   * **E Number** (e.g., `E220`)
   * **Allergens** (e.g., `Sulphites`, `Eggs`, `Milk`)
   * **Details**
3. Use the **top and bottom pagination bars** and search box to browse your ingredients, or click **Import / Export** to manage them via Excel/CSV.

---

## 5. Back Labels, Printing & Public Digital Product Passport

Open any product by clicking its name on the dashboard (`/products/:id`):

* **Bottle Label Preview (100 × 120 mm SVG):** Shows your brand, wine title, appellation & vintage, ordered ingredients (with bold allergens), energy per 100 ml, warning icons, operator details, country of origin, mandatory `750 ml   13.5% vol` line, and permanent QR code.
* **Download label (SVG):** Saves a vector print-ready SVG file.
* **Print label:** Opens your browser's print dialog sized cleanly to 100 × 120 mm.
* **QR (SVG) / QR (PNG):** Downloads only the QR code in vector or high-resolution PNG format.
* **Open public passport:** Opens `/qr/product/:id?src=qr` — the mobile-friendly page consumers see when they scan the bottle (works without login).

---

## 6. Importing Demo Products or Migrating Between Accounts / Websites

Follow these steps to populate any fresh user account or copy products from one deployment to another:

1. Download **[`demo-products.xlsx`](./demo-products.xlsx)** from this repository (or click **Export Excel** on an existing account).
2. Log in to the target account/website on the **Products** page (`/products`).
3. Click **`Import Excel / CSV`** and select `demo-products.xlsx` (or your exported `.xlsx` / `.csv` file).
4. The importer automatically:
   * Imports all 44+ product fields (wine details, nutrition, warnings, certifications, FBO, manufacturing address, GPS coordinates, SKU, EAN, links).
   * Restores each product's **bottle image** from the embedded Excel image (or falls back to `Image URL`) and saves it to the target website's storage.
   * Matches or creates all **linked ingredients** inside the target user's own private Ingredients library and attaches them in exact label order.
