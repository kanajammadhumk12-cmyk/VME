# VME Product Requirements Document

## Summary
VME (Vehicle Mechanic Electrician) is an on-demand vehicle assistance application for customers and verified mechanics or electricians. It supports emergency and scheduled service requests for bikes, scooters, cars, EVs, and commercial vehicles.

## Users
- **Customers:** browse services, select vehicle and issue details, share a location, compare nearby technicians, and submit a booking.
- **Mechanics:** receive relevant mechanical service requests and maintain technician availability.
- **Electricians:** receive electrical and EV diagnostics requests.

## Core requirements
- Provide a responsive dark/light interface and role-based customer, mechanic, and electrician views.
- Support a seven-step booking wizard: vehicle type, brand/model, category, task/EV issue, location/details, payment selection, and confirmation.
- Show India-relevant UPI and bank net-banking choices as prototype-only until a payment provider is integrated.
- Never collect or store raw credit/debit card details, CVV, PIN, OTP, or bank login credentials.
- Do not link or save customer bank accounts for payments; bank authentication must remain on an approved provider or bank page.
- For EV requests, collect registration number, issue type, and a required complaint photo while applying EV-specific safety guidance.
- Require at least one complaint photo for every vehicle booking. The customer may take it with the mobile camera or select up to five JPG, PNG, or WebP images; attach the photo metadata to the demo booking and mark it as shared with the selected mechanic or electrician.
- Require email-verification registration and password reset by six-digit codes.
- Support multiple independent customer, mechanic, and electrician accounts, with a single assigned role per account and separate sessions.
- Allow customer accounts to search verified mechanic or electrician accounts within 25 km.
- Persist customer booking details in SQLite and deliver each booking to the selected, verified nearby mechanic or electrician's authenticated inbox.
- Never expose technician email addresses or phone numbers in directory responses.
- Preserve static demo and mock-only behavior until a real booking or live-tracking service is implemented.

## Functional acceptance criteria
1. Customer registration requires name, username, email, phone, password, and role.
2. Mechanic/electrician registration requires valid latitude and longitude.
3. Passwords are at least 12 characters and at most 128 characters.
4. Verification and reset codes expire after ten minutes.
5. Sessions are server-backed and expire after 12 hours or seven days with Remember Me.
6. Technician directory requires an authenticated customer session.
7. Invalid, cross-origin, oversized, and malformed authentication requests receive explicit errors.
8. EV registration number is mandatory in the booking wizard.
9. Payment method choices do not authorize or process transactions in the current release; booking confirmation says no money was charged.
10. Multiple role-specific accounts can be registered and authenticated independently; role-mismatched login and customer-only directory access are rejected.
11. A customer booking saves vehicle, issue, location, quote, demo payment status, and complaint photo metadata, and only its assigned technician can retrieve it.

## Out of scope for the current release
- Real payments or PCI-sensitive card processing; live payments require a compliant provider-hosted checkout.
- Persistent order, review, chat, and live location-tracking records.
- Push notifications, VoIP, real-time dispatch, and maps provider integration.
- MCP server installation or external agent orchestration.
