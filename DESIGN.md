# VME Design Document

## Experience principles
- Use clear vehicle and issue terminology for non-technical users.
- Keep emergency actions prominent and separate from routine repair or maintenance.
- Present EV electrical hazards and required specialist guidance before confirmation.
- Preserve the user's wizard progress while moving backward and forward.
- Keep role switching visually explicit and prevent technician accounts from seeing customer-only directory controls.

## Application shell
- Fixed top navigation with brand, role indicator, theme control, profile, and menu.
- Side drawer for dashboard, orders, offers, contact, help, reviews, settings, and account actions.
- Main content area with home, service wizard, orders, offers, contact, help, reviews, and settings views. Guests can browse the public app without a forced login dialog.
- Responsive CSS in `frontend/css/style.css`.

## Booking flow
1. Select vehicle type.
2. Select brand and model, then enter the vehicle registration number. The number is required for electric vehicles and optional for other vehicles.
3. Select service category.
4. Select a service task or EV-specific issue.
5. Enter the service location and problem description, and attach at least one required complaint photo. Mobile devices should open the rear camera for capture; customers may select up to five supported images. Show a preview and send the attachment metadata to the assigned mechanic or electrician.
6. Select a payment method.
7. Review and confirm the order.

Payment methods are prototype-only. Show Indian UPI and bank net-banking options without implying a transaction occurred; the net-banking option may expand to show Razorpay's published bank list. Booking confirmation must state that no money was charged and identify the selected demo method. Do not link or save customer bank accounts; when live payments are available, send customers to provider-hosted bank authorization. Never ask users to enter card or bank credentials into VME.

The home view shows guests and signed-in roles a demo preview of payment methods and tracking stages. The booking payment step and booking status view also display the tracking stages. Clearly label previews and sample bookings: VME does not process payments or provide live technician GPS tracking in this prototype.

The booking wizard must let users view and select a demo payment method before confirming the booking. Require sign-in and validate booking details only when they submit; never imply that choosing a method charges the customer.

## States
- `guest`, `customer`, `mechanic`, and `electrician` authentication states.
- Registration signs users in immediately without email or mobile verification. The email and phone fields are collected for account contact and recovery only.
- Protected booking and account actions request sign-in when needed; opening the app does not force authentication.
- Optional code entry for password recovery and contact changes remains server-side and never depends on browser storage.
- Booking draft state is held in browser JavaScript and should move to server persistence before production.
- Loading, empty, invalid, expired, denied, and success states must use visible feedback.
- Theme preference is stored in local storage.

## Accessibility
- Use semantic controls, visible focus, labels, and button text.
- Preserve sufficient contrast in both themes.
- Add `aria-live` for asynchronous status and keep icon-only controls labelled.
- Do not communicate validation only through color.
