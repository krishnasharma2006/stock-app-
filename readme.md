# [YOUR_APP_NAME] - Smart Inventory & Kitchen Manager (Firebase Edition)

> A comprehensive inventory management solution built on Firebase, designed for retail stores and optimized for cloud kitchens, restaurants, and multi-location food businesses.



## 🚀 About The Project

This project provides a powerful, serverless inventory tool. It's designed for two main user groups:
1.  **Retail Managers:** Get a simple, powerful tool for real-time stock tracking, supplier management, and reordering.
2.  **Food & Beverage Businesses (Cloud Kitchens, Restaurants):** Unlock advanced features. This app connects your inventory directly to your recipes. It calculates dish availability, menu costs, and profit margins, and even generates prep lists based on your sales plan—all powered by a scalable Firebase backend.

## ✨ Key Features

### 1. Core Inventory Management
* **Real-Time Database:** Uses **Cloud Firestore** or **Realtime Database** for instant data synchronization across all devices.
* **Expiry Date Tracking:** Log expiry dates and use **Cloud Functions** to trigger alerts before items go bad.
* **Multi-Location Management:** A single dashboard for business owners to view and manage inventory across multiple branches, with data segregated by location.

### 2. Kitchen & Recipe Management
* **Recipe-Based Tracking:** Define recipes by linking specific ingredients (e.g., 1 Burger = 1 bun, 1 patty, 20g sauce) stored in Firestore.
* **Dish Availability Checker:** Instantly check if all required ingredients are in stock to make a dish.
* **Menu & Recipe Costing:** Input ingredient purchase costs. The app calculates the exact cost to make one dish, helping you set prices and calculate profit margins.

### 3. Operations & Procurement
* **Sales-Based Planning:** Input your sales forecast. A **Cloud Function** can run to automatically generate:
    * A **Prep List** for your kitchen staff.
    * A **Shopping List** of all required ingredients.
* **Supplier Management:** Store and manage a central list of your supplier contacts in Firestore.
* **Purchase History:** Track which items you bought from which supplier, making it simple to reorder.

### 4. Alerts & Notifications
* **Low-Stock Alerts:** Get automatic in-app push notifications via **Firebase Cloud Messaging (FCM)** when any item falls below a preset threshold.
* **WhatsApp Integration (via Cloud Function):** A dedicated **Cloud Function** can be set up to listen for low-stock events and trigger a message via a third-party gateway (like Twilio) to your WhatsApp.

---

## 👥 Target Audience

* **Retail Store Managers:** For straightforward, real-time inventory control.
* **Cloud Kitchen Operators:** To manage a lean, fast-moving inventory tied to a digital menu.
* **Restaurant Owners:** To control food costs, manage recipes, and reduce waste.
* **Multi-Location F&B Owners:** To get a high-level, real-time view of operations.

---

## 🛠️ Technology Stack

* **Frontend:** React / React Native / Flutter (Firebase has excellent SDKs for all)
* **Backend-as-a-Service (BaaS):** **Firebase**
* **Database:** **Cloud Firestore** (for complex, scalable data) or **Firebase Realtime Database** (for pure speed)
* **Backend Logic:** **Firebase Cloud Functions** (for running server-side code like alerts, calculations, and 3rd-party API calls)
* **Authentication:** **Firebase Authentication** (for secure email/password, social, and phone login)
* **Push Notifications:** **Firebase Cloud Messaging (FCM)**
* **File Storage:** **Cloud Storage for Firebase** (for uploading menu item images, supplier invoices, etc.)
* **Hosting:** **Firebase Hosting** (for deploying the web app version)

---

## 🏁 Getting Started

### Prerequisites

* Node.js & npm
* Git
* **Firebase CLI:** `npm install -g firebase-tools`
* A **Firebase Project** created in the [Firebase Console](https://console.firebase.google.com/).

### Installation & Setup

1.  **Create your Firebase Project:**
    * Go to the [Firebase Console](https://console.firebase.google.com/).
    * Click "Add project" and follow the steps.
    * Upgrade your project to the "Blaze (Pay-as-you-go)" plan to use Cloud Functions for third-party calls (like the WhatsApp API).

2.  **Clone the repo:**
    ```sh
    git clone [https://github.com/](https://github.com/)[YourUsername]/[YourRepoName].git
    cd [YourRepoName]
    ```

3.  **Login to Firebase:**
    ```sh
    firebase login
    ```

4.  **Initialize Firebase in your project:**
    * Run the command:
        ```sh
        firebase init
        ```
    * Select the features you need: **Firestore**, **Functions**, **Hosting**, **Storage**, and **Emulators**.
    * Link it to the Firebase project you created.
    * Configure the default directories (e.g., `public` for hosting, `functions` for functions).

5.  **Install Frontend Dependencies:**
    * Navigate to your client-side folder (e.g., `client`):
        ```sh
        cd client
        npm install
        ```

6.  **Add Firebase Config to your Frontend:**
    * In the Firebase Console, go to **Project Settings > General**.
    * Scroll down to "Your apps" and register a new "Web app" (</>).
    * Firebase will give you a `firebaseConfig` object.
    * Copy this object into your frontend's environment file (e.g., `.env` or a `firebaseConfig.js` file).
    ```js
    // Example: src/firebaseConfig.js
    const firebaseConfig = {
      apiKey: "AIza...",
      authDomain: "your-project-id.firebaseapp.com",
      projectId: "your-project-id",
      storageBucket: "your-project-id.appspot.com",
      messagingSenderId: "12345...",
      appId: "1:12345..."
    };
    ```

7.  **Install Functions Dependencies:**
    * Navigate to your functions folder:
        ```sh
        cd functions
        npm install
        ```
    * *Note: Add any third-party APIs here, e.g., `npm install twilio` for the WhatsApp alerts.*

8.  **Deploy your Firebase project:**
    * To deploy everything (rules, functions, hosting):
        ```sh
        firebase deploy
        ```
    * To deploy only functions:
        ```sh
        firebase deploy --only functions
        ```

9.  **Run the local development server:**
    * Navigate back to your client folder:
        ```sh
        cd ../client
        npm start
        ```

---

## Usage (How It Works)

1.  **Setup:** Log in. Add your locations, suppliers, and all inventory items (with quantities, costs, and expiry dates) to Firestore.
2.  **Define Recipes:** Go to the "Recipes" section and create your menu items, linking them to ingredients.
3.  **Track:** As you sell dishes, the app updates Firestore, and all connected devices see the new inventory levels in real-time.
4.  **Plan:** Use the "Sales Plan" feature. This can trigger a Cloud Function to calculate required items.
5.  **Get Alerts:** FCM will send a push notification to your device when a Cloud Function detects low stock.

---

## License

Distributed under the MIT License. See `LICENSE.txt` for more information.

---

## ✉️ Contact

[Your Name] - [your.email@example.com]

Project Link: [https://github.com/[YourUsername]/[YourRepoName]](https://github.com/[YourUsername]/[YourRepoName])

---

## Scaffold Created (what I added)

I created a minimal scaffold to get you started quickly. Files added:

- `client/` - Vite + React client app (small placeholder UI and Firebase init helper)
- `functions/` - Firebase Cloud Functions folder with a sample `lowStockAlert` trigger
- `firebase.json` - Firebase config mapping `functions` and `hosting`

Quick local setup (PowerShell):

```powershell
cd "d:\stock app\client"
npm install
cd "..\\functions"
npm install
```

To run the client locally:

```powershell
cd "d:\stock app\client"
npm run dev
```

To deploy to Firebase (after configuring your project and adding real `firebaseConfig`):

```powershell
firebase login
firebase init    # choose Firestore, Functions, Hosting
firebase deploy
```

Next steps I can take:

- Finish implementing core features (recipes, inventory CRUD, authentication)
- Add example Firestore security rules and sample seed data
- Wire up FCM and a WhatsApp/Twilio example function for alerts

If you want, I can continue and implement the inventory models and basic UI flows next. Tell me which piece you'd like prioritized.

---

**Windows: "nvm not recognized" / installing Node 18**

If you saw the error "nvm : The term 'nvm' is not recognized..." it means `nvm` is not installed on your Windows machine. Firebase Cloud Functions commonly use Node 18; here's how to install and use Node 18 on Windows safely.

Recommended approach: install `nvm-windows` (Node Version Manager for Windows)

1. Download the installer from the official `nvm-windows` releases:
    - Visit: https://github.com/coreybutler/nvm-windows/releases
    - Download the latest `nvm-setup.zip` or `nvm-setup.exe` and run the installer as an administrator.

2. Open a new PowerShell (important — the PATH updates when you open a new shell) and run:

```powershell
# install Node 18 (example exact version)
nvm install 18.20.0
# switch to Node 18
nvm use 18.20.0
# verify
node -v
npm -v
```

3. Re-run installs in the repo (from PowerShell):

```powershell
cd "d:\stock app\functions"
npm install

cd "d:\stock app\client"
npm install
```

If you cannot install `nvm-windows`, alternative approaches:
- Download and install Node 18 LTS directly from https://nodejs.org/en/download/ (choose the Windows installer).
- Use another version manager like `nvs` (https://github.com/jasongin/nvs).

Notes on the EBADENGINE warning you saw earlier:
- That warning appears when `package.json` specifies a Node engine not matching your local Node. It is a warning only — I relaxed `functions/package.json` to `">=18"` to avoid blocking installs on newer Node versions. For deployment, prefer matching the Cloud Functions runtime (Node 18 is recommended).

If you'd like, I can:
- Add these instructions to `README.md` (done) and mark the todo complete.
- Attempt `npm audit fix` and update vulnerable dependencies next.
- Walk you through installing `nvm-windows` step-by-step (I can prepare the download link and exact clicks if you want).

---

**Upgrade Node (recommended) — for Vite 7 and modern toolchain**

If you want to run the latest tooling (Vite 7, newer plugins) and avoid runtime errors like `crypto.hash is not a function`, upgrade your local Node to a modern supported runtime (Node 20.19+ or Node 22.12+). The recommended approach on Windows is `nvm-windows`.

1) Install `nvm-windows` (interactive installer)
    - Download the installer: https://github.com/coreybutler/nvm-windows/releases
    - Download `nvm-setup.zip` or `nvm-setup.exe` (choose the latest release) and run it as Administrator.

2) Open a *new* PowerShell (important — a new shell picks up the PATH changes) and run these commands to install Node 22 and use it:

```powershell
# install a Node 22.x version (example 22.21.0)
nvm install 22.21.0
# switch to Node 22
nvm use 22.21.0
# verify
node -v
npm -v
```

3) Reinstall and test the project after switching Node:

```powershell
# reinstall dependencies for functions and client
cd "d:\stock app\functions"
npm install
cd "d:\stock app\client"
npm install

# start the dev server
npm run dev
```

Notes & alternatives:
- If you cannot use `nvm-windows`, you can download the Node 22 installer directly from https://nodejs.org/en/download/ and run it.
- Upgrading Node is safe for this repo: `functions` uses Node >=18 for Cloud Functions but will work with Node 22 locally; `client` benefits from Node 22 for Vite 7.

After you switch to Node 22 and confirm the dev server works, tell me and I'll re-run the Vite 7 upgrade path (if you want to move to Vite 7+ permanently) or proceed with feature work.