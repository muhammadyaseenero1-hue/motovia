"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { carCategories, cars, money, type Car } from "./data";

type SheetCar = Partial<Car> & {
  id?: string;
  Car_ID?: string;
  name?: string;
  Car_Name?: string;
  brand?: string;
  Brand?: string;
  model?: string;
  Model?: string;
  year?: number | string;
  Year?: number | string;
  fuelType?: string;
  Fuel_Type?: string;
  transmission?: string;
  Transmission?: string;
  seats?: number | string;
  Seating_Capacity?: number | string;
  price?: number | string;
  Price_Per_Day?: number | string;
};

function normalizeSheetCar(row: SheetCar) {
  return {
    id: String(row.id ?? row.Car_ID ?? ""),
    name: row.name ?? row.Car_Name,
    brand: row.brand ?? row.Brand,
    model: row.model ?? row.Model,
    year: Number(row.year ?? row.Year) || undefined,
    fuelType: row.fuelType ?? row.Fuel_Type,
    transmission: row.transmission ?? row.Transmission,
    seats: Number(row.seats ?? row.Seating_Capacity) || undefined,
    price: Number(row.price ?? row.Price_Per_Day) || undefined,
  };
}

let carsRequest: Promise<SheetCar[] | null> | null = null;
let carsRetryAfter = 0;
let cachedSheetCars: SheetCar[] | null = null;
let carsCacheUntil = 0;

function fetchSheetCars() {
  if (cachedSheetCars && Date.now() < carsCacheUntil) return Promise.resolve(cachedSheetCars);
  if (carsRequest) return carsRequest;
  if (Date.now() < carsRetryAfter) return Promise.resolve(null);
  carsRequest = fetch("/api/sheets?action=cars", { signal: AbortSignal.timeout(8_000) })
    .then(async response => {
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.configured || !Array.isArray(result.data)) {
        carsRetryAfter = Date.now() + 30_000;
        return null;
      }
      cachedSheetCars = result.data as SheetCar[];
      carsCacheUntil = Date.now() + 30_000;
      return cachedSheetCars;
    })
    .catch(() => {
      carsRetryAfter = Date.now() + 30_000;
      return null;
    })
    .finally(() => { carsRequest = null; });
  return carsRequest;
}

function useCars() {
  const [fleet, setFleet] = useState<Car[]>(cars);
  useEffect(() => {
    void fetchSheetCars().then(rows => {
      if (!rows) return;
      const liveFleet = rows.map(normalizeSheetCar).filter(row => row.id).map(row => {
        const base = cars.find(car => car.id === row.id);
        return {
          ...base,
          id: row.id,
          name: row.name || base?.name || `${row.brand || "Premium"} ${row.model || "Car"}`,
          brand: row.brand || base?.brand || "Premium",
          model: row.model || base?.model || row.name || "Car",
          year: row.year || base?.year || new Date().getFullYear(),
          image: base?.image || cars[0].image,
          category: base?.category || "Sedans",
          fuelType: row.fuelType || base?.fuelType || "Petrol",
          transmission: row.transmission || base?.transmission || "Automatic",
          seats: row.seats || base?.seats || 5,
          price: row.price || base?.price || 0,
          availability: base?.availability || "Available",
          description: base?.description || "A premium vehicle ready for your next journey.",
        } as Car;
      });
      if (liveFleet.length) setFleet(liveFleet);
    });
  }, []);
  return fleet;
}

export function Header() {
  return <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">◉</span><span>Moto<span className="red">Via</span><small>PREMIUM RENTALS</small></span></Link><nav><Link href="/">Home</Link><Link href="/cars">Explore Cars</Link><a href="/#categories">Categories</a><a href="/#why-choose-us">About Us</a><Link href="/tracking">⌕ &nbsp;Track Booking</Link></nav><div className="header-actions"><Link className="header-bookings" href="/my-bookings">My bookings</Link><Link className="admin-link" href="/admin">Admin / Owner</Link><Link className="button button-red header-cta" href="/cars">Book a car <span>→</span></Link></div></header>;
}

export function Shell({ children, dashboard = false }: { children: ReactNode; dashboard?: boolean }) {
  return <><Header/><main id="main-content" className={dashboard ? "dashboard-wrap" : "page-wrap"}>{children}</main><footer className="footer"><Link className="brand" href="/"><span className="brand-mark">◉</span><span>Moto<span className="red">Via</span></span></Link><span>Premium drives, made simple.</span><div className="footer-links"><Link href="/my-bookings">My bookings</Link><Link href="/admin">Admin</Link><Link href="/owner">Fleet owner</Link></div><span>© 2026 MotoVia</span></footer></>;
}

export function CarCard({ car }: { car: typeof cars[number] }) {
  return <article className="car-card">
    <Link href={`/cars/${car.id}`} className="car-photo" style={{ backgroundImage: `url('${car.image}')` }} aria-label={`View ${car.name}`}>
      {car.badge && <span className="badge">{car.badge}</span>}<span className={`availability-badge ${car.availability === "Available" ? "is-available" : "is-pending"}`}>{car.availability}</span><span className="photo-arrow">↗</span>
    </Link>
    <div className="car-info">
      <div className="between"><div><span className="eyebrow">{car.category} · {car.year}</span><h3>{car.name}</h3><p className="car-brand">{car.brand} {car.model}</p></div>{car.rating && <span className="rating">★ {car.rating}</span>}</div>
      <p className="car-description">{car.description}</p>
      <div className="car-specs"><span>{car.seats} seats</span><span>{car.fuelType}</span><span>{car.transmission}</span></div>
      <div className="between car-bottom"><div><strong>{money(car.price)}</strong><span className="muted"> / day</span></div><div className="car-actions"><Link className="button button-outline" href={`/cars/${car.id}`}>Details</Link><Link className="button button-red" href={`/booking?car=${car.id}`}>{car.availability === "Available" ? "Book now" : "Request booking"}</Link></div></div>
    </div>
  </article>;
}

export function HomePage() {
  const fleet = useCars();
  return <Shell><section className="hero"><div className="hero-copy"><span className="eyebrow light">ZERO SECURITY DEPOSIT · INSTANT CONFIRMATION</span><h1>Find your<br/><span>perfect drive.</span></h1><p>Premium cars for every journey. Book in minutes and hit the road with confidence.</p><Link className="button button-red" href="/cars">Explore our fleet <span>→</span></Link><div className="hero-trust"><span>★★★★★</span><span>Trusted by 12,000+ happy drivers</span></div></div><div className="hero-art"><div className="hero-caption"><span>YOUR NEXT JOURNEY</span><b>Starts here.</b></div></div><div className="hero-stat"><b>4.9/5</b><span>Guest rating</span></div></section><form action="/cars" className="search-card"><div><label>Pickup location</label><select name="location" defaultValue="Bengaluru Airport"><option>Bengaluru Airport</option><option>Central Bengaluru</option><option>Mumbai Airport</option><option>Delhi Airport</option></select></div><div><label>Pick-up date</label><input name="pickup" type="date" defaultValue="2026-11-20"/></div><div><label>Return date</label><input name="return" type="date" defaultValue="2026-11-23"/></div><button className="button button-red">Search cars <span>→</span></button></form><section className="section" id="categories"><div className="section-head"><div><span className="eyebrow">CURATED FOR YOU</span><h2>Featured cars</h2><p>Find the right ride for wherever life takes you.</p></div><Link className="text-link" href="/cars">View all cars ↗</Link></div><div className="car-grid">{fleet.slice(0, 6).map(car => <CarCard key={car.id} car={car}/>)}</div></section><section className="how" id="why-choose-us"><div><span className="eyebrow">SIMPLE BY DESIGN</span><h2>Your journey in<br/>three easy steps.</h2></div><div className="steps"><div><b>01</b><h3>Choose your car</h3><p>Browse a handpicked fleet that fits your plans.</p></div><div><b>02</b><h3>Book with ease</h3><p>Share your details and confirm your trip in minutes.</p></div><div><b>03</b><h3>Enjoy the drive</h3><p>Pick up your car and make the most of every mile.</p></div></div></section></Shell>;
}

export function CarsPage({ initialCategory = "All cars", location = "", pickup = "", returnDate = "" }: { initialCategory?: string; location?: string; pickup?: string; returnDate?: string }) {
  const fleet = useCars();
  const [category, setCategory] = useState<string>(carCategories.includes(initialCategory as (typeof carCategories)[number]) ? initialCategory : "All cars");
  const [brand, setBrand] = useState("All brands");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [maxPrice, setMaxPrice] = useState(250000);
  const brands = useMemo(() => [...new Set(fleet.map(car => car.brand))].sort(), [fleet]);
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const results = fleet.filter(car => {
      const matchesCategory = category === "All cars" || car.category === category;
      const matchesBrand = brand === "All brands" || car.brand === brand;
      const matchesBudget = car.price <= maxPrice;
      const searchable = `${car.name} ${car.brand} ${car.model} ${car.year} ${car.category} ${car.fuelType}`.toLowerCase();
      return matchesCategory && matchesBrand && matchesBudget && searchable.includes(normalizedQuery);
    });
    if (sort === "price-low") return results.sort((a, b) => a.price - b.price);
    if (sort === "price-high") return results.sort((a, b) => b.price - a.price);
    return results;
  }, [brand, category, fleet, maxPrice, query, sort]);

  return <Shell>
    <div className="page-intro"><span className="eyebrow">THE MOTOVIA COLLECTION</span><h1>Find your next<br/><span className="red">great drive.</span></h1><p>Explore {fleet.length} exceptional cars, curated for every kind of journey.</p></div>
    {(location || pickup || returnDate) && <div className="trip-context">Your search <b>{location || "Bengaluru Airport"}</b>{pickup && <> · Pick-up <b>{pickup}</b></>}{returnDate && <> · Return <b>{returnDate}</b></>}</div>}
    <div className="listing-toolbar"><label className="search-field">⌕ <input aria-label="Search cars" placeholder="Search by make, model or year" value={query} onChange={e => setQuery(e.target.value)}/></label><label className="sort-control">Sort <select aria-label="Sort cars by price" value={sort} onChange={e => setSort(e.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label><span className="muted">{filtered.length} cars</span></div>
    <div className="listing-layout"><aside className="filters"><div className="between"><h3>Refine your drive</h3><button className="plain" onClick={() => { setCategory("All cars"); setBrand("All brands"); setQuery(""); setSort("featured"); setMaxPrice(250000); }}>Reset</button></div>
      <label htmlFor="category-filter">Category</label><select id="category-filter" value={category} onChange={e => setCategory(e.target.value)}><option>All cars</option>{carCategories.map(item => <option key={item}>{item}</option>)}</select>
      <label htmlFor="brand-filter">Brand</label><select id="brand-filter" value={brand} onChange={e => setBrand(e.target.value)}><option>All brands</option>{brands.map(item => <option key={item}>{item}</option>)}</select>
      <label htmlFor="price-filter">Daily budget <b>{money(maxPrice)}</b></label><input id="price-filter" type="range" min="2000" max="250000" step="1000" value={maxPrice} onChange={e => setMaxPrice(Number(e.target.value))}/>
      <div className="filter-note"><b>Every MotoVia booking includes</b><p>✓ Curated premium vehicles<br/>✓ Dedicated guest support<br/>✓ Flexible trip planning</p></div>
    </aside><div className="car-grid listing-grid">{filtered.length ? filtered.map(car => <CarCard key={car.id} car={car}/>) : <div className="empty-state">No cars match those filters. Try another category or brand.</div>}</div></div>
  </Shell>;
}

export function CarDetails({ id }: { id: string }) {
  const fleet = useCars();
  const car = fleet.find(item => item.id === id) ?? cars.find(item => item.id === id) ?? cars[0];
  return <Shell>
    <div className="breadcrumb"><Link href="/">Home</Link> / <Link href="/cars">Explore cars</Link> / {car.name}</div>
    <div className="detail-layout">
      <div>
        <div className="detail-photo" style={{ backgroundImage: `url('${car.image}')` }} />
        <div className="detail-description">
          <span className="eyebrow">{car.category} · {car.year}</span>
          <h2>{car.brand} {car.model}</h2>
          <p>{car.description}</p>
          <div className="feature-grid">
            <span>Fuel · {car.fuelType}</span><span>Transmission · {car.transmission}</span>
            <span>Seating · {car.seats}</span><span>Status · {car.availability}</span>
            <span>Car ID · {car.id}</span>
          </div>
        </div>
      </div>
      <aside className="booking-summary">
        <span className="eyebrow">YOUR MOTOVIA SELECTION</span><h1>{car.name}</h1>
        {car.rating && <div className="rating">★ {car.rating} <span className="muted"> · MotoVia rated</span></div>}<hr />
        <div className="summary-line"><span>Category</span><b>{car.category}</b></div>
        <div className="summary-line"><span>Model year</span><b>{car.year}</b></div>
        <div className="summary-line"><span>Daily rate</span><b>{money(car.price)}</b></div>
        <div className="summary-line"><span>Availability</span><b>{car.availability}</b></div>
        <div className="price-total"><span>Estimated total · 3 days</span><b>{money(car.price * 3)}</b></div>
        <Link className="button button-red full" href={`/booking?car=${car.id}`}>{car.availability === "Available" ? "Book this car" : "Request this car"} <span>→</span></Link>
        <p className="center muted small">Your booking request continues in the next step.</p>
      </aside>
    </div>
  </Shell>;
}

type SavedBooking = {
  id: string;
  name: string;
  car: string;
  pickup?: string;
  returnDate?: string;
  location?: string;
  phone?: string;
  email?: string;
  createdAt?: string;
  status?: string;
};

const BOOKINGS_STORAGE_KEY = "motovia-bookings";
const LATEST_BOOKING_STORAGE_KEY = "motovia-booking";

function readSavedBookings(): SavedBooking[] {
  try {
    const stored = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    const bookings: SavedBooking[] = Array.isArray(parsed) ? parsed.filter((entry): entry is SavedBooking => Boolean(entry && typeof entry.id === "string" && typeof entry.car === "string")) : [];
    const latestValue = localStorage.getItem(LATEST_BOOKING_STORAGE_KEY);
    const latest: unknown = latestValue ? JSON.parse(latestValue) : null;
    if (latest && typeof latest === "object" && "id" in latest && "car" in latest && typeof latest.id === "string" && typeof latest.car === "string" && !bookings.some(booking => booking.id === latest.id)) {
      bookings.push(latest as SavedBooking);
    }
    return bookings;
  } catch {
    return [];
  }
}

export function BookingPage({ initialCar = "CAR002" }: { initialCar?: string }) {
  const router = useRouter();
  const fleet = useCars();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [phone, setPhone] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const carId = formData.get("car")?.toString() || "CAR002";
    const selectedCar = fleet.find(car => car.id === carId) || cars[0];
    const pickupDate = formData.get("pickup")?.toString() || "";
    const returnDate = formData.get("return")?.toString() || "";
    if (!pickupDate || !returnDate || returnDate <= pickupDate) {
      setError("Your return date must be after your pickup date.");
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    const booking: SavedBooking = {
      id: `MV-${Math.floor(100000 + Math.random() * 900000)}`,
      name: (formData.get("name") || "Guest").toString(),
      car: carId,
      pickup: pickupDate,
      returnDate,
      location: formData.get("location")?.toString(),
      phone,
      email: formData.get("email")?.toString(),
      createdAt: new Date().toISOString(),
      status: selectedCar?.availability === "Available" ? "Booking request received" : "Pending fleet verification",
    };
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/sheets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "createBooking", name: booking.name, phone: booking.phone, email: booking.email, carId, pickupDate: booking.pickup, returnDate: booking.returnDate, pickupLocation: booking.location, returnLocation: booking.location, pricePerDay: selectedCar.price }) });
      const result = await response.json();
      if (!response.ok || !result.configured || result.error) {
        throw new Error(result.error || "Google Sheets is unavailable, so your booking was not submitted.");
      }
      const bookingId = result.data?.id || result.data?.Booking_ID;
      if (!bookingId) {
        throw new Error("Your booking was saved, but its reference could not be read. Check My Bookings or contact support.");
      }
      booking.id = bookingId;
      const saved = readSavedBookings().filter(item => item.id !== booking.id);
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify([...saved, booking]));
      localStorage.setItem(LATEST_BOOKING_STORAGE_KEY, JSON.stringify(booking));
      router.push(`/booking/confirmation?id=${booking.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save your booking. Please try again.");
      setSaving(false);
    }
  }
  return <Shell><div className="form-wrap"><div className="form-heading"><span className="eyebrow">JUST A FEW DETAILS</span><h1>Let’s get you on the road.</h1><p>Complete your booking request below.</p></div><form className="booking-form" onSubmit={submit}><div className="form-section"><h2>Trip details</h2><label>Choose your car<select name="car" defaultValue={fleet.some(car => car.id === initialCar) ? initialCar : fleet[0]?.id || "CAR002"}>{fleet.map(car => <option key={car.id} value={car.id}>{car.brand} {car.model} ({car.year}) — {money(car.price)}/day · {car.availability}</option>)}</select></label><p className="small muted">Cars marked pending verification are booking requests until the fleet is confirmed.</p><div className="form-row"><label>Pick-up date<input type="date" name="pickup" required defaultValue="2026-11-20"/></label><label>Return date<input type="date" name="return" required defaultValue="2026-11-23"/></label></div><label>Pick-up location<input name="location" required defaultValue="Bengaluru Kempegowda Airport (BLR)"/></label></div><div className="form-section"><h2>Your details</h2><label>Full name<input name="name" required placeholder="Your legal name"/></label><div className="form-row"><label>Mobile number<input name="phone" required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} placeholder="10-digit mobile number" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}/></label><label>Email address<input name="email" type="email" placeholder="you@example.com"/></label></div></div><label className="checkline"><input type="checkbox" required/> I agree to the booking terms and cancellation policy.</label>{error && <div role="alert" className="notice">{error}</div>}<button disabled={saving} className="button button-red full">{saving ? "Saving your request…" : "Confirm booking request →"}</button><p className="small muted center">Your booking request is sent securely to MotoVia.</p></form></div></Shell>;
}

export function ConfirmationPage({ initialId = "" }: { initialId?: string }) {
  return <Shell><div className="confirmation"><div className="success-icon">✓</div><span className="eyebrow">YOU’RE ALL SET</span><h1>Ready for your journey.</h1><p>Your booking request has been received. We’ll follow up with the latest status.</p><div className="booking-id">BOOKING REFERENCE <b>{initialId || "MV-123456"}</b></div><div className="confirm-actions"><Link className="button button-red" href={`/tracking?id=${initialId}`}>Track your booking →</Link><Link className="button button-outline" href="/my-bookings">My bookings</Link><Link className="button button-outline" href="/">Back to home</Link></div></div></Shell>;
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<SavedBooking[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setBookings(readSavedBookings());
    setLoaded(true);
  }, []);

  return <Shell>
    <div className="page-intro"><span className="eyebrow">YOUR MOTOVIA ACCOUNT</span><h1>My bookings</h1><p>All booking requests saved in this browser.</p></div>
    {!loaded ? <div className="empty-state">Loading your bookings…</div> : bookings.length === 0 ? <div className="empty-state my-bookings-empty"><h2>No bookings yet</h2><p>Your booking requests will appear here after you submit a reservation.</p><Link className="button button-red" href="/cars">Explore cars <span>→</span></Link></div> : <div className="my-bookings-list">
      {[...bookings].reverse().map(booking => {
        const car = cars.find(item => item.id === booking.car);
        const status = booking.status || (car?.availability === "Available" ? "Booking request received" : "Pending fleet verification");
        return <article className="my-booking-card" key={booking.id}>
          <div className="my-booking-heading"><div><span className="eyebrow">BOOKING REFERENCE</span><h2>{booking.id}</h2></div><span className={`status-pill ${status.toLowerCase().includes("pending") ? "pending" : ""}`}>{status}</span></div>
          <div className="my-booking-content">
            {car && <div className="my-booking-photo" style={{ backgroundImage: `url('${car.image}')` }} />}
            <div className="my-booking-details">
              <h3>{car?.name || `Car ${booking.car}`}</h3>
              {car && <p>{car.brand} {car.model} · {car.year} · {car.category}</p>}
              <div className="my-booking-facts"><span><b>Pick-up</b>{booking.pickup || "Not provided"}</span><span><b>Return</b>{booking.returnDate || "Not provided"}</span><span><b>Location</b>{booking.location || "Not provided"}</span><span><b>Daily rate</b>{car ? `${money(car.price)} / day` : "Not available"}</span></div>
              <div className="my-booking-guest"><b>Booked by:</b> {booking.name || "Guest"}{booking.phone && <> · {booking.phone}</>}{booking.email && <> · {booking.email}</>}</div>
              {booking.createdAt && <small className="muted">Request submitted {new Date(booking.createdAt).toLocaleString()}</small>}
            </div>
            {car && <Link className="button button-outline my-booking-action" href={`/cars/${car.id}`}>View car</Link>}
          </div>
        </article>;
      })}
    </div>}
  </Shell>;
}

export function TrackingPage({ initialId = "" }: { initialId?: string }) {
  const [found, setFound] = useState(false);
  const [id, setId] = useState(initialId);
  const [phone, setPhone] = useState("");
  const [booking, setBooking] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function lookup(e: FormEvent) {
    e.preventDefault(); setError(""); setLoading(true); setFound(false);
    try {
      const response = await fetch(`/api/sheets?action=booking&id=${encodeURIComponent(id || initialId)}&phone=${encodeURIComponent(phone)}`);
      const result = await response.json();
      if (result.configured) {
        if (!response.ok || result.error || !result.data) throw new Error(result.error || "Booking not found.");
        setBooking(result.data); setFound(true); return;
      }
      const saved = readSavedBookings().find(item => item.id === (id || initialId) && item.phone === phone);
      if (!saved) throw new Error("Booking not found. Check your reference and mobile number.");
      setBooking({ id: saved.id, status: saved.status || "Pending", pickup: saved.pickup || "", returnDate: saved.returnDate || "", pickupLocation: saved.location || "" }); setFound(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to find this booking."); }
    finally { setLoading(false); }
  }
  return <Shell><div className="tracking-page"><span className="eyebrow">HERE FOR THE WHOLE JOURNEY</span><h1>Track your booking.</h1><p>Enter your booking reference and mobile number to see your latest trip details.</p><form className="tracking-form" onSubmit={lookup}><label>Booking reference<input required value={id} onChange={e => setId(e.target.value)} placeholder="e.g. BKG004"/></label><label>Mobile number<input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Your booking mobile number"/></label><button disabled={loading} className="button button-red">{loading ? "Looking up…" : "Find my booking →"}</button></form>{error && <div role="alert" className="notice">{error}</div>}{found && booking && <section className="tracking-result"><div className="between"><div><span className="eyebrow">BOOKING REFERENCE</span><h2>{booking.id}</h2></div><span className="status-pill">{booking.status}</span></div><div className="timeline"><div className="done"><i>✓</i><b>Request received</b><span>{booking.pickup} · {booking.pickupLocation}</span></div><div className={booking.status === "Confirmed" || booking.status === "Dispatched" ? "done" : ""}><i>{booking.status === "Confirmed" || booking.status === "Dispatched" ? "✓" : "2"}</i><b>{booking.status}</b><span>Latest update from MotoVia.</span></div><div><i>3</i><b>Enjoy your journey</b><span>Return · {booking.returnDate}</span></div></div><Link href="/cars" className="text-link">Explore more cars ↗</Link></section>}</div></Shell>;
}

type SheetBooking = { id: string; customerId: string; pickup: string; returnDate: string; pickupLocation: string; returnLocation: string; days: number; pricePerDay: number; total: number; status: string };

function AdminDashboard() {
  const router = useRouter();
  const [bookings, setBookings] = useState<SheetBooking[]>([]);
  const [fleet, setFleet] = useState<Car[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  async function signOut() {
    await fetch("/api/admin-auth", { method: "DELETE" });
    router.refresh();
  }

  async function refresh() {
    setLoading(true); setError("");
    try {
      const [bookingResponse, carsResponse] = await Promise.all([
        fetch("/api/sheets?action=bookings"), fetch("/api/sheets?action=cars"),
      ]);
      const [bookingResult, carsResult] = await Promise.all([bookingResponse.json(), carsResponse.json()]);
      setConfigured(Boolean(bookingResult.configured || carsResult.configured));
      if (!bookingResponse.ok && bookingResponse.status !== 503) throw new Error(bookingResult.error || "Could not load bookings.");
      if (!carsResponse.ok && carsResponse.status !== 503) throw new Error(carsResult.error || "Could not load fleet.");
      if (bookingResult.configured && (bookingResult.error || !bookingResponse.ok)) throw new Error(bookingResult.error || "Could not load bookings.");
      if (carsResult.configured && (carsResult.error || !carsResponse.ok)) throw new Error(carsResult.error || "Could not load fleet.");
      setBookings(Array.isArray(bookingResult.data) ? bookingResult.data : []);
      if (Array.isArray(carsResult.data)) {
        const mapped = (carsResult.data as SheetCar[]).map(normalizeSheetCar).filter(row => row.id).map(row => {
          const base = cars.find(car => car.id === row.id);
          return { ...base, id: row.id, name: row.name || base?.name || `${row.brand || "Premium"} ${row.model || "Car"}`, brand: row.brand || base?.brand || "Premium", model: row.model || base?.model || row.name || "Car", year: row.year || base?.year || 2024, image: base?.image || cars[0].image, category: base?.category || "Sedans", fuelType: row.fuelType || base?.fuelType || "Petrol", transmission: row.transmission || base?.transmission || "Automatic", seats: row.seats || base?.seats || 5, price: row.price || base?.price || 0, availability: base?.availability || "Available", description: base?.description || "Premium vehicle" } as Car;
        });
        setFleet(mapped);
      }
      if (!bookingResult.configured && !carsResult.configured) setNotice("Google Sheets is not connected. Configure MOTOVIA_SHEETS_URL and MOTOVIA_SHEETS_TOKEN to enable live sync.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to sync with Google Sheets."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void refresh(); }, []);

  async function updateStatus(id: string, status: string) {
    setBusyId(id); setNotice(""); setError("");
    try {
      const response = await fetch("/api/sheets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "updateBookingStatus", id, status }) });
      const result = await response.json();
      if (!result.configured || !response.ok || result.error) throw new Error(result.error || "Google Sheets sync is not configured.");
      setBookings(current => current.map(booking => booking.id === id ? { ...booking, status } : booking));
      setNotice(`${id} updated to ${status}.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update the booking."); }
    finally { setBusyId(""); }
  }

  function exportBookings() {
    const fields = ["Booking_ID", "Customer_ID", "Pickup_Date", "Return_Date", "Pickup_Location", "Return_Location", "Total_Days", "Price_Per_Day", "Total_Amount", "Booking_Status"] as const;
    const rows = [fields.join(","), ...bookings.map(booking => [booking.id, booking.customerId, booking.pickup, booking.returnDate, booking.pickupLocation, booking.returnLocation, booking.days, booking.pricePerDay, booking.total, booking.status].map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([rows], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "motovia-bookings.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  const pending = bookings.filter(booking => /pending/i.test(booking.status)).length;
  return <Shell dashboard><div className="dashboard-head"><div><span className="eyebrow">MOTOVIA ADMIN</span><h1>Admin operations central</h1><p>Fleet and booking operations · Google Sheets {configured ? "connection" : "demo mode"}</p></div><div className="dashboard-actions"><button className="button button-outline" onClick={signOut}>Sign out</button><button className="button button-outline" onClick={exportBookings}>↓ Export sheet</button><button className="button button-red" onClick={() => void refresh()} disabled={loading}>↻ Sync Google Sheets</button></div></div>
    {!configured && notice && <div className="notice" role="status">{notice}</div>}{error && <div className="notice" role="alert">{error}</div>}{notice && configured && <div className="notice" role="status">{notice}</div>}
    <div className="metric-grid"><div className="metric"><span>TOTAL BOOKINGS</span><b>{bookings.length}</b><small>From the Bookings sheet</small></div><div className="metric"><span>ACTIVE FLEET</span><b>{fleet.length || cars.length}</b><small>Vehicles in Cars sheet</small></div><div className="metric"><span>PENDING APPROVALS</span><b>{pending}</b><small>Requires your attention</small></div><div className="metric"><span>SHEET CONNECTION</span><b className={configured ? "connected" : "disconnected"}>{configured ? "Connected" : "Offline"}</b><small>{loading ? "Syncing…" : configured ? "Live data" : "Local fallback"}</small></div></div>
    <section className="dashboard-panel admin-table-panel"><div className="section-head"><div><span className="eyebrow">CARS SHEET</span><h2>Fleet management</h2><p>Registration numbers are intentionally excluded.</p></div></div><div className="table-scroll"><table><thead><tr><th>CAR ID</th><th>CAR / BRAND</th><th>MODEL YEAR</th><th>FUEL · TRANS.</th><th>SEATS</th><th>PRICE / DAY</th></tr></thead><tbody>{(fleet.length ? fleet : cars.slice(0, 8)).map(car => <tr key={car.id}><td className="mono red">{car.id}</td><td><b>{car.name}</b><small className="table-subline">{car.brand}</small></td><td>{car.model} · {car.year}</td><td>{car.fuelType} · {car.transmission}</td><td>{car.seats}</td><td><b>{money(car.price)}</b></td></tr>)}</tbody></table></div></section>
    <section className="dashboard-panel admin-table-panel"><div className="section-head"><div><span className="eyebrow">BOOKINGS SHEET</span><h2>Bookings management</h2><p>Approve, reject, or dispatch bookings. Updates are written to the sheet.</p></div></div><div className="table-scroll"><table><thead><tr><th>BOOKING ID</th><th>CUSTOMER ID</th><th>PICKUP · RETURN</th><th>LOCATIONS</th><th>DAYS × RATE</th><th>TOTAL</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{bookings.map(booking => <tr key={booking.id}><td className="mono"><b>{booking.id}</b></td><td className="muted">{booking.customerId}</td><td>{booking.pickup} → {booking.returnDate}</td><td>{booking.pickupLocation}{booking.returnLocation && booking.returnLocation !== booking.pickupLocation ? ` → ${booking.returnLocation}` : ""}</td><td>{booking.days} × {money(booking.pricePerDay)}</td><td><b className="red">{money(booking.total)}</b></td><td><span className={`status-pill ${/pending/i.test(booking.status) ? "pending" : ""}`}>{booking.status}</span></td><td><div className="booking-actions">{/^(pending|booking request received)$/i.test(booking.status) ? <><button disabled={busyId === booking.id} onClick={() => void updateStatus(booking.id, "Confirmed")}>Approve</button><button className="reject" disabled={busyId === booking.id} onClick={() => void updateStatus(booking.id, "Rejected")}>Reject</button></> : /confirmed/i.test(booking.status) ? <button disabled={busyId === booking.id} onClick={() => void updateStatus(booking.id, "Dispatched")}>Dispatch</button> : <span className="muted">—</span>}</div></td></tr>)}{!loading && bookings.length === 0 && <tr><td colSpan={8} className="empty-table">{configured ? "No bookings in the sheet yet." : "Connect Google Sheets to load bookings."}</td></tr>}</tbody></table></div></section>
  </Shell>;
}

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin-auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      setPassword(""); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to sign in."); }
    finally { setLoading(false); }
  }
  return <Shell><div className="form-wrap admin-login-wrap"><div className="form-heading"><span className="eyebrow">MOTOVIA ADMIN</span><h1>Admin sign in</h1><p>Sign in to access fleet and booking operations.</p></div><form className="booking-form" onSubmit={submit}><label>Admin password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>{error && <div className="notice" role="alert">{error}</div>}<button className="button button-red full" disabled={loading}>{loading ? "Signing in…" : "Sign in →"}</button></form></div></Shell>;
}

export function Dashboard({ owner = false }: { owner?: boolean }) {
  if (!owner) return <AdminDashboard />;
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState("Overview");
  const title = owner ? "Fleet owner dashboard" : "Admin operations central";
  return <Shell dashboard><div className="dashboard-head"><div><span className="eyebrow">MOTOVIA {owner ? "OWNER PORTAL" : "ADMIN"}</span><h1>{title}</h1><p>Monday, November 16, 2026 · Bengaluru</p></div><div className="dashboard-actions"><button className="button button-outline" onClick={() => setNotice("Report exported for this demo.")}>↓ Export report</button><button className="button button-red" onClick={() => setNotice(owner ? "Your vehicle form is ready." : "New vehicle form is ready.")}>+ {owner ? "Add a car" : "Add vehicle"}</button></div></div><div className="dash-tabs">{["Overview", owner ? "My cars" : "Bookings", owner ? "Earnings" : "Approvals", "Reports"].map(item => <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>{notice && <div className="notice">{notice}<button onClick={() => setNotice("")}>×</button></div>}<div className="metric-grid"><div className="metric"><span>{owner ? "MONTHLY EARNINGS" : "TOTAL BOOKINGS"}</span><b>{owner ? "₹2,48,500" : "1,284"}</b><small className="positive">↑ 12.8% this month</small></div><div className="metric"><span>{owner ? "ACTIVE VEHICLES" : "ACTIVE FLEET"}</span><b>{owner ? "08" : "86"}</b><small>Across all locations</small></div><div className="metric"><span>{owner ? "PENDING REQUESTS" : "PENDING APPROVALS"}</span><b>{owner ? "04" : "12"}</b><small>Requires your attention</small></div><div className="metric"><span>{owner ? "AVERAGE RATING" : "GUEST SATISFACTION"}</span><b>4.9 <span className="rating">★</span></b><small className="positive">↑ 0.2 this month</small></div></div><section className="dashboard-panel"><div className="section-head"><div><span className="eyebrow">{tab.toUpperCase()}</span><h2>{owner ? "Recent booking requests" : "Recent bookings"}</h2></div><button className="text-link" onClick={() => setTab("Bookings")}>View all ↗</button></div><div className="table-scroll"><table><thead><tr><th>BOOKING ID</th><th>GUEST</th><th>VEHICLE</th><th>DATES</th><th>AMOUNT</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{[["MV-104829", "Aarav Mehta", "BMW 5 Series", "Nov 20 – 23", "₹21,600", "Confirmed"], ["MV-104828", "Diya Shah", "Mercedes Benz C-Class", "Nov 21 – 24", "₹19,500", "Pending"], ["MV-104827", "Kabir Rao", "Toyota Fortuner", "Nov 22 – 25", "₹29,400", "Confirmed"], ["MV-104826", "Mira Kapoor", "Ford Mustang", "Nov 23 – 25", "₹29,000", "Pending"]].map(row => <tr key={row[0]}>{row.slice(0, 5).map((value, i) => <td key={i}>{value}</td>)}<td><span className={`status-pill ${row[5] === "Pending" ? "pending" : ""}`}>{row[5]}</span></td><td><button className="plain red" onClick={() => setNotice(`${row[0]} opened in the demo.`)}>Details</button></td></tr>)}</tbody></table></div></section></Shell>;
}
