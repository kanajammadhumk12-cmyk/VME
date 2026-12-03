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
- Main content area with home, service wizard, orders, offers, contact, help, reviews, and settings views.
- Responsive CSS in `frontend/css/style.css`.

## Booking flow
1. Select vehicle type.
2. Select brand and model.
3. Select service category.
4. Select a service task or EV-specific issue.
5. Enter location, description, EV registration number, and at least one required complaint photo. Mobile devices should open the rear camera for capture; customers may select up to five supported images. Show a preview and send the attachment metadata to the assigned mechanic or electrician.
6. Select a payment method.
7. Review and confirm the order.

Payment methods are prototype-only. Show Indian UPI and bank net-banking options without implying a transaction occurred; the net-banking option may expand to show Razorpay's published bank list. Booking confirmation must state that no money was charged and identify the selected demo method. Do not link or save customer bank accounts; when live payments are available, send customers to provider-hosted bank authorization. Never ask users to enter card or bank credentials into VME.

## States
- `guest`, `customer`, `mechanic`, and `electrician` authentication states.
- Registration presents separate email and mobile verification cards with independent status, send/resend cooldowns, expiry countdowns, editable unverified contacts, six-digit OTP entry, and clear success/error feedback. Both channels must be verified before entering the application.
- OTP entry supports one-time-code autofill, digit movement, paste, and backspace on narrow mobile screens; verification remains server-side and never depends on browser storage.
- Booking draft state is held in browser JavaScript and should move to server persistence before production.
- Loading, empty, invalid, expired, denied, and success states must use visible feedback.
- Theme preference is stored in local storage.

## Accessibility
- Use semantic controls, visible focus, labels, and button text.
- Preserve sufficient contrast in both themes.
- Add `aria-live` for asynchronous status and keep icon-only controls labelled.
- Do not communicate validation only through color.
