# MotoVia

Next.js App Router car rental site. The fleet is currently defined in `app/data.ts`; bookings are a browser-only demo stored in local storage.

## Run locally

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Routes

- `/` homepage
- `/cars` listing and filters
- `/cars/CAR002` car details
- `/booking?car=CAR002` booking form
- `/booking/confirmation?id=BKG004` demo confirmation
- `/tracking` booking tracker
- `/admin` admin dashboard
- `/owner` fleet owner dashboard

The inventory includes the 8 cars from the `Cars` Google Sheet tab with category, brand, search, daily budget, and price sorting filters. Booking submission requires a live Google Sheets configuration; the site does not report an unsaved local booking as successful.

## Google Sheets sync

The admin page and booking flow can use spreadsheet `1HhwYxJXhfHPmVwUjEG6kxaDyeLLK9-dAIa1J8p7C8m8`. The Apps Script source is in `apps-script/Code.gs`.

The `apps-script/Code.gs` API requires a token for every GET and POST action. It supports car actions `cars`, `car`, `addCar`, `updateCar`, and `deleteCar`, plus booking actions `bookings`, `booking`, `createBooking` (`addBooking`), and `updateBookingStatus` (`updateBooking`). It uses the `Cars` and `Bookings` tabs and preserves existing car headers. Expected car columns are `Car_ID`, `Car_Name`, `Brand`, `Model`, `Year`, `Registration_No`, `Fuel_Type`, `Transmission`, `Seating_Capacity`, and `Price_Per_Day`; booking columns include `Booking_ID`, `Customer_ID`, `Pickup_Date`, `Return_Date`, `Pickup_Location`, `Return_Location`, `Total_Days`, `Price_Per_Day`, `Total_Amount`, and `Booking_Status`. Booking creation may add `Customer_Name`, `Phone`, and `Email` when those booking columns are absent.

To configure the token, open the Apps Script editor and run `setupMotoviaSheetsToken` once. Copy the returned secret into `.env.local` as `MOTOVIA_SHEETS_TOKEN` (do not put it in client-side variables or commit the file). The function stores the same value in Script Properties under `MOTOVIA_SHEETS_TOKEN`; it does not log it or return it from HTTP API actions. Set `MOTOVIA_SHEETS_URL` to the deployed `/exec` URL, set a unique admin password of at least 14 characters and a random session secret of at least 32 characters, then restart Next.js. GET requests send the token as a query parameter because Apps Script exposes `e.parameter`; POST requests send it in the JSON body. The Next.js proxy keeps the token server-side.

Deploy the updated Apps Script as a new version of the existing web app deployment (or create a deployment if none exists), with access set to the audience required by the site. The existing deployment does not pick up code edits until a new version is deployed. Keep the same spreadsheet and tabs; no spreadsheet data or existing headers need to be replaced. If `Bookings` is missing or empty, run `setupMotoviaBookingsSheet` once from the Apps Script editor; it creates the tab and its header row without touching the `Cars` tab.

Next.js keeps the deployment token out of browser code. `/admin`, the bookings list API, and booking status updates require the signed, HTTP-only admin session. Customer booking creation and phone-verified booking lookup remain public.
# motovia
# motovia
# motovia
# motovia
# motovia
