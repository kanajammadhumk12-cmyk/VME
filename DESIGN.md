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
5. Enter location, description, EV registration number, and optional attachments.
6. Select a payment method.
7. Review and confirm the order.

## States
- `guest`, `customer`, `mechanic`, and `electrician` authentication states.
- Booking draft state is held in browser JavaScript and should move to server persistence before production.
- Loading, empty, invalid, expired, denied, and success states must use visible feedback.
- Theme preference is stored in local storage.

## Accessibility
- Use semantic controls, visible focus, labels, and button text.
- Preserve sufficient contrast in both themes.
- Add `aria-live` for asynchronous status and keep icon-only controls labelled.
- Do not communicate validation only through color.
