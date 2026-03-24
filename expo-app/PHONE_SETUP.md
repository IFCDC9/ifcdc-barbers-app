# Run the app on your Samsung phone (Expo Go)

The easiest way to run the app on a physical device is using **Expo Go** — no build or Metro setup required.

> **Tip:** If your PC's IP changes, run `ipconfig` and update `expo-app\.env` with `EXPO_PUBLIC_API_BASE_URL=http://YOUR_IP:5000`.

## 1. Install Expo Go

On your Samsung phone, install **Expo Go** from the Google Play Store.

## 2. Start the backend

In one terminal:

```powershell
cd c:\Users\ifcdc\OneDrive\Desktop\IFCDC-BARBERS-APP\IFCDC-BARBERS-APP
npm run dev
```

Leave this running (it serves the API on port 5000).

## 3. Start the app

In a second terminal:

```powershell
cd c:\Users\ifcdc\OneDrive\Desktop\IFCDC-BARBERS-APP\IFCDC-BARBERS-APP\expo-app
npm run start:phone
```

## 4. Connect phone and PC to the same Wi‑Fi

Your phone and PC must be on the **same Wi‑Fi network**.

## 5. Scan the QR code

Use your phone’s camera (or Expo Go’s QR scanner) to scan the QR code shown in the terminal. The app will open in Expo Go.

---

### If the QR code doesn’t connect (different Wi‑Fi or firewall)

Use tunnel mode:

```powershell
$env:EXPO_USE_TUNNEL="1"; npm run start:phone
```

This creates a public URL so the phone can reach the app even when it’s not on the same network (it may be slower).
