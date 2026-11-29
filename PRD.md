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
- For EV requests, collect registration number, issue type, and optional photo/video metadata while applying EV-specific safety guidance.
- Require email-verification registration and password reset by six-digit codes.
- Allow customer accounts to search verified mechanic or electrician accounts within 25 km.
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

## Out of scope for the current release
- Real payments or PCI-sensitive card processing.
- Persistent booking, order, review, chat, and location-tracking records.
- Push notifications, VoIP, real-time dispatch, and maps provider integration.
- MCP server installation or external agent orchestration.
