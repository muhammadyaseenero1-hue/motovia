const SPREADSHEET_ID = '1HhwYxJXhfHPmVwUjEG6kxaDyeLLK9-dAIa1J8p7C8m8';
const CARS_TAB = 'Cars';
const BOOKINGS_TAB = 'Bookings';

function doGet(e) {
  const params = (e && e.parameter) || {};
  return respond_(run_(params.action, params));
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (_) {}
  const params = (e && e.parameter) || {};
  const input = Object.assign({}, params, body);
  return respond_(run_(body.action || params.action, input));
}

/** Run once from the Apps Script editor. Copy the returned value directly to
 * Next.js MOTOVIA_SHEETS_TOKEN. The token is stored in Script Properties and
 * is never written to logs or returned by an HTTP API action.
 */
function setupMotoviaSheetsToken() {
  const token = [Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid()]
    .join('').replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('MOTOVIA_SHEETS_TOKEN', token);
  return token;
}

/** Run once from the Apps Script editor if the Bookings tab is missing or empty. */
function setupMotoviaBookingsSheet() {
  const book = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = book.getSheetByName(BOOKINGS_TAB);
  let created = false;
  if (!sheet) {
    sheet = book.insertSheet(BOOKINGS_TAB);
    created = true;
  }
  const values = sheet.getDataRange().getValues();
  if (!values.length || !String(values[0][0] || '')) {
    const headers = ['Booking_ID', 'Customer_ID', 'Pickup_Date', 'Return_Date', 'Pickup_Location', 'Return_Location', 'Total_Days', 'Price_Per_Day', 'Total_Amount', 'Booking_Status', 'Car_ID', 'Customer_Name', 'Phone', 'Email'];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return { created: created, tab: sheet.getName() };
}

function run_(action, input) {
  try {
    if (!isAuthorized_(input && input.token)) return { ok: false, error: 'Unauthorized.' };
    if (action === 'cars') return { ok: true, data: readObjects_(CARS_TAB).map(publicCar_) };
    if (action === 'car') {
      const row = readObjects_(CARS_TAB).find(item => String(item.Car_ID) === String(input.id));
      if (!row) throw new Error('Car was not found.');
      return { ok: true, data: publicCar_(row) };
    }
    if (action === 'addCar') return { ok: true, data: addCar_(input) };
    if (action === 'updateCar') return { ok: true, data: updateCar_(input) };
    if (action === 'deleteCar') return { ok: true, data: deleteCar_(input) };
    if (action === 'bookings') return { ok: true, data: readObjects_(BOOKINGS_TAB).map(publicBooking_) };
    if (action === 'booking') {
      const id = String(input.id || input.Booking_ID || input.bookingId || '');
      const row = readObjects_(BOOKINGS_TAB).find(item => String(item.Booking_ID) === id);
      if (!row) throw new Error('Booking was not found. Check the reference and phone number.');
      if (input.phone && row.Phone && String(row.Phone) !== String(input.phone)) throw new Error('Booking was not found. Check the reference and phone number.');
      return { ok: true, data: publicBooking_(row) };
    }
    if (action === 'createBooking' || action === 'addBooking') return { ok: true, data: createBooking_(input) };
    if (action === 'updateBookingStatus' || action === 'updateBooking') return { ok: true, data: updateBookingStatus_(input) };
    throw new Error('Unsupported action.');
  } catch (error) {
    const message = String(error.message || error);
    const suppliedToken = input && input.token ? String(input.token) : '';
    return { ok: false, error: suppliedToken ? message.split(suppliedToken).join('[redacted]') : message };
  }
}

function isAuthorized_(providedToken) {
  const expected = PropertiesService.getScriptProperties().getProperty('MOTOVIA_SHEETS_TOKEN');
  return Boolean(expected && providedToken && String(providedToken) === expected);
}

function readObjects_(tabName) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(tabName);
  if (!sheet) throw new Error('Missing sheet tab: ' + tabName);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values.shift().map(String);
  return values.filter(row => row.some(value => value !== '')).map(row => Object.fromEntries(headers.map((key, index) => [key, row[index]])));
}

function publicCar_(row) {
  return {
    id: String(row.Car_ID || ''), name: String(row.Car_Name || ''), brand: String(row.Brand || ''),
    model: String(row.Model || ''), year: Number(row.Year || 2024), fuelType: String(row.Fuel_Type || 'Petrol'),
    transmission: String(row.Transmission || 'Automatic'), seats: Number(row.Seating_Capacity || 5),
    price: Number(row.Price_Per_Day || 0),
  };
}

function publicBooking_(row) {
  return {
    id: String(row.Booking_ID || ''),
    customerId: String(row.Customer_ID || ''),
    carId: String(row.Car_ID || ''),
    name: String(row.Customer_Name || ''),
    phone: String(row.Phone || ''),
    email: String(row.Email || ''),
    pickup: dateString_(row.Pickup_Date), returnDate: dateString_(row.Return_Date),
    pickupLocation: String(row.Pickup_Location || ''), returnLocation: String(row.Return_Location || ''),
    days: Number(row.Total_Days || 0), pricePerDay: Number(row.Price_Per_Day || 0),
    total: Number(row.Total_Amount || 0), status: String(row.Booking_Status || 'Pending'),
  };
}

const CAR_FIELDS_ = {
  id: 'Car_ID', name: 'Car_Name', brand: 'Brand', model: 'Model', year: 'Year',
  registrationNo: 'Registration_No', fuelType: 'Fuel_Type', transmission: 'Transmission',
  seats: 'Seating_Capacity', price: 'Price_Per_Day',
};

function carSheet_() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(CARS_TAB);
  if (!sheet) throw new Error('Missing sheet tab: ' + CARS_TAB);
  if (sheet.getLastColumn() < 1) throw new Error('Cars sheet must contain its existing header row.');
  return sheet;
}

function carValues_(input, headers, existing) {
  const result = existing ? existing.slice() : headers.map(() => '');
  Object.keys(CAR_FIELDS_).forEach(key => {
    const column = CAR_FIELDS_[key];
    const index = headers.indexOf(column);
    if (index < 0) return; // Never add, rename, or reorder existing sheet headers.
    if (Object.prototype.hasOwnProperty.call(input, key)) result[index] = input[key];
    else if (Object.prototype.hasOwnProperty.call(input, column)) result[index] = input[column];
  });
  return result;
}

function addCar_(input) {
  const sheet = carSheet_();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  const values = carValues_(input, headers);
  const idIndex = headers.indexOf('Car_ID');
  if (idIndex < 0) throw new Error('Cars sheet is missing the Car_ID header.');
  const id = String(values[idIndex] || '').trim();
  if (!id) throw new Error('Car_ID is required.');
  if (readObjects_(CARS_TAB).some(row => String(row.Car_ID) === id)) throw new Error('A car with this ID already exists.');
  sheet.appendRow(values);
  const result = {};
  headers.forEach((header, index) => { result[header] = values[index]; });
  return publicCar_(result);
}

function updateCar_(input) {
  const id = String(input.id || input.Car_ID || '').trim();
  if (!id) throw new Error('Car ID is required.');
  const sheet = carSheet_();
  const range = sheet.getDataRange();
  const values = range.getValues();
  if (!values.length) throw new Error('Cars sheet is missing its header row.');
  const headers = values[0].map(String);
  const idIndex = headers.indexOf('Car_ID');
  const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idIndex]) === id);
  if (idIndex < 0 || rowIndex < 1) throw new Error('Car was not found.');
  const updated = carValues_(input, headers, values[rowIndex]);
  updated[idIndex] = values[rowIndex][idIndex]; // Car IDs are immutable through updates.
  sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([updated]);
  const result = {};
  headers.forEach((header, index) => { result[header] = updated[index]; });
  return publicCar_(result);
}

function deleteCar_(input) {
  const id = String(input.id || input.Car_ID || '').trim();
  if (!id) throw new Error('Car ID is required.');
  const sheet = carSheet_();
  const values = sheet.getDataRange().getValues();
  const headers = values.length ? values[0].map(String) : [];
  const idIndex = headers.indexOf('Car_ID');
  const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idIndex]) === id);
  if (idIndex < 0 || rowIndex < 1) throw new Error('Car was not found.');
  sheet.deleteRow(rowIndex + 1);
  return { id: id, deleted: true };
}

function bookingHeaders_(sheet) {
  const lastColumn = Math.max(1, sheet.getLastColumn());
  const values = sheet.getRange(1, 1, 1, lastColumn).getValues();
  const headers = (values[0] || []).map(String);
  const required = ['Booking_ID', 'Customer_ID', 'Pickup_Date', 'Return_Date', 'Pickup_Location', 'Return_Location', 'Total_Days', 'Price_Per_Day', 'Total_Amount', 'Booking_Status', 'Car_ID', 'Customer_Name', 'Phone', 'Email'];
  required.forEach(name => {
    if (!headers.includes(name)) {
      headers.push(name);
      sheet.getRange(1, headers.length).setValue(name);
    }
  });
  return headers;
}

function nextBookingId_(rows) {
  const highest = rows.reduce((max, row) => {
    const match = /^BKG(\d+)$/.exec(String(row.Booking_ID || ''));
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return 'BKG' + String(highest + 1).padStart(3, '0');
}

function createBooking_(input) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(BOOKINGS_TAB);
  if (!sheet) throw new Error('Missing sheet tab: ' + BOOKINGS_TAB);
  const pickup = new Date(input.pickupDate || input.Pickup_Date);
  const returned = new Date(input.returnDate || input.Return_Date);
  if (isNaN(pickup.getTime()) || isNaN(returned.getTime()) || returned <= pickup) throw new Error('Return date must be after the pickup date.');
  const carId = String(input.carId || input.Car_ID || '').trim();
  const name = String(input.name || input.Customer_Name || '').trim();
  const phone = String(input.phone || input.Phone || '').trim();
  if (!name) throw new Error('Customer name is required.');
  if (!phone) throw new Error('Phone number is required.');
  if (!carId) throw new Error('Selected car does not exist');
  if (Number(input.pricePerDay || input.Price_Per_Day) <= 0) throw new Error('Please provide the required booking details.');
  const cars = readObjects_(CARS_TAB);
  if (!cars.some(row => String(row.Car_ID) === carId)) throw new Error('Selected car does not exist');
  const headers = bookingHeaders_(sheet);
  const id = nextBookingId_(readObjects_(BOOKINGS_TAB));
  const days = Math.ceil((returned - pickup) / 86400000);
  const row = {
    Booking_ID: id, Customer_ID: String(input.Customer_ID || input.customerId || 'GUEST'),
    Car_ID: carId, Customer_Name: name, Phone: phone, Email: String(input.email || input.Email || ''),
    Pickup_Date: input.pickupDate || input.Pickup_Date, Return_Date: input.returnDate || input.Return_Date,
    Pickup_Location: input.pickupLocation || input.Pickup_Location,
    Return_Location: input.returnLocation || input.Return_Location || input.pickupLocation || input.Pickup_Location,
    Total_Days: days, Price_Per_Day: Number(input.pricePerDay || input.Price_Per_Day),
    Total_Amount: days * Number(input.pricePerDay || input.Price_Per_Day), Booking_Status: 'Pending',
  };
  sheet.appendRow(headers.map(header => row[header] === undefined ? '' : row[header]));
  return publicBooking_(row);
}

function updateBookingStatus_(input) {
  const status = String(input.status || input.Booking_Status || '');
  if (!['Confirmed', 'Rejected', 'Dispatched', 'Completed', 'Cancelled'].includes(status)) throw new Error('Unsupported booking status.');
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(BOOKINGS_TAB);
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(String);
  const idColumn = headers.indexOf('Booking_ID');
  const statusColumn = headers.indexOf('Booking_Status');
  const id = String(input.id || input.Booking_ID || input.bookingId || '');
  const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idColumn]) === id);
  if (rowIndex < 1 || statusColumn < 0) throw new Error('Booking was not found.');
  sheet.getRange(rowIndex + 1, statusColumn + 1).setValue(status);
  return { id: id, status: status };
}

function dateString_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(value || '');
}

function respond_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
