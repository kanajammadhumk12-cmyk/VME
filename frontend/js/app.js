// @ts-nocheck
/* global VME_DATA, VME_EV_DATA */
/**
 * VME - Vehicle Mechanic Electrician
 * Core Application Engine & State Controller
 */

// Application State
const state = {
  activeView: 'home', // 'home', 'vehicle', 'service', 'repair', 'profile', 'about', 'orders', 'offers', 'contact', 'help', 'reviews', 'settings', 'mechanic_dash', 'electrician_dash'
  userRole: 'customer', // 'customer' | 'mechanic' | 'electrician'
  isLoggedIn: false,
  currentUser: {
    id: '',
    name: 'Guest',
    username: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    address: '',
    city: '',
    bio: '',
    avatar: '👨‍💼',
    userType: 'customer',
    paymentMethods: []
  },
  
  // User's Registered Garage Vehicles
  vehicles: [
    {
      id: 'v1',
      type: 'ev_cars',
      typeName: 'EV Cars',
      brand: 'Tata Motors',
      model: 'Nexon EV',
      regNumber: 'KA 03 MK 7721',
      year: '2023',
      batteryHealth: '97% SOH',
      lastService: '12 Jan 2026'
    },
    {
      id: 'v2',
      type: 'bikes',
      typeName: 'Bikes',
      brand: 'Royal Enfield',
      model: 'Classic 350',
      regNumber: 'KA 01 EK 4482',
      year: '2022',
      batteryHealth: '12.6V Good',
      lastService: '04 Oct 2025'
    }
  ],

  // Booking Wizard Step & State
  addVehicleDraft: { type: '', brand: '', model: '', regNumber: '' },
  bookingStep: 1,
  bookingDraft: {
    vehicleType: 'ev_cars',
    brand: 'Tata Motors',
    model: 'Nexon EV',
    category: 'emergency',
    problemId: 'em_ev_dead_bms',
    problemName: 'EV Main Battery Dead / BMS Safety Lockout',
    evIssueType: 'mechanical',
    evIssueId: '',
    registrationNumber: '',
    attachments: [],
    complaintPhotos: [],
    complaintPhotoUrls: [],
    laborCharge: null,
    laborPeriod: null,
    problemDescription: '',
    location: 'Outer Ring Road near Ecospace Tech Park, Bellandur, Bengaluru',
    lat: 12.9260,
    lng: 77.6762,
    technicianType: 'electrician', // 'mechanic' or 'electrician'
    paymentMethod: 'upi_gpay',
    appliedOffer: null
  },
  nearbyTechnicians: [],
  nearbyTechniciansKey: '',
  nearbyTechniciansStatus: 'idle',
  nearbyTechniciansError: '',
  nearbyTechniciansRequestId: 0,
  selectedTechnicianId: '',
  bookingSubmitting: false,

  // Active Ongoing Booking (null or object)
  activeOrder: {
    id: 'VME-SOS-9042',
    date: 'Today, Just Now',
    isDemo: true,
    status: 'en_route', // 'submitted', 'assigned', 'en_route', 'arrived', 'completed'
    vehicle: 'Tata Motors Nexon EV (KA 03 MK 7721)',
    category: 'Emergency Service',
    problem: 'EV Main Battery Dead / BMS Safety Lockout',
    laborCharge: null,
    laborPeriod: null,
    technician: {
      id: 'TECH-102',
      name: 'Vikas Sundaram',
      role: 'Electrician',
      rating: 4.95,
      phone: '+91 97410 44821',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80',
      workshop: 'Vikas Volt EV & Auto Electricals',
      etaMins: 8,
      distanceKm: 2.1
    },
    location: 'Outer Ring Road near Ecospace Tech Park, Bengaluru',
    paymentMethod: 'Google Pay (UPI)',
    messages: [
      { sender: 'tech', text: 'Hello Madhu MK! I have received your EV battery emergency request. Heading towards your location with specialized BMS diagnostic kit.', time: '10 mins ago' },
      { sender: 'user', text: 'Thanks Vikas! The car is parked on the left shoulder right before the flyover.', time: '8 mins ago' },
      { sender: 'tech', text: 'Noted! I am crossing Central Mall now, estimated arrival in 7 minutes.', time: '4 mins ago' }
    ]
  },

  // Past Service Orders
  pastOrders: [
    {
      id: 'VME-ORD-8114',
      date: '14 Jan 2026',
      status: 'completed',
      vehicle: 'Royal Enfield - Classic 350 (KA 01 EK 4482)',
      category: 'Basic Services',
      problem: 'Engine Oil Change + Sump Washer (10W-30 / 20W-40)',
      technician: {
        name: 'Rajesh Sharma',
        role: 'Mechanic',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80'
      },
      cost: 'Parts and labor quoted separately',
      ratingGiven: 5,
      invoiceId: 'INV-2026-8114'
    },
    {
      id: 'VME-ORD-7629',
      date: '02 Dec 2025',
      status: 'completed',
      vehicle: 'Tata Motors Nexon EV (KA 03 MK 7721)',
      category: 'Replace',
      problem: 'EV Anti-Bacterial HEPA Cabin Air Filter',
      technician: {
        name: 'Vikas Sundaram',
        role: 'Electrician',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80'
      },
      cost: 'Parts and labor quoted separately',
      ratingGiven: 5,
      invoiceId: 'INV-2025-7629'
    }
  ],

  // In-App Direct VoIP Calling State
  callActive: false,
  callTimerSec: 0,
  callTimerInterval: null,
  callMuted: false,
  callSpeaker: true,

  // Settings & Permissions State
  permissions: {
    locationPrivacy: 'while_using', // 'while_using', 'always', 'never'
    contactPermission: true,
    bankingPermission: true,
    cameraPermission: true,
    micSpeakerPermission: true,
    dataSharing: false
  },

  security: {
    biometricLogin: true,
    twoFactorAuth: true
  },

  connectedAccounts: {
    google: true,
    apple: false,
    whatsapp: true
  },

  theme: 'dark', // 'dark' or 'light'
};

let activeVerificationState = null;
let verificationCountdownTimer = null;
let authModalInteracted = false;

// ==========================================================================
// INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  initSpotlightEffects();
  initTheme();
  initNavigation();
  initRoleSegmentSwitcher();
  initBookingWizard();
  initInAppCall();
  initInAppChat();
  initLiveMapTracker();
  initOrdersView();
  initOffersView();
  initReviewsView();
  initVehicleGarage();
  initSettingsView();
  initAuthModals();
  renderProfileView();
  renderPaymentMethodsPreview();
  updateUIForRole();
  renderActiveOrderBanner();
  void initializeAuthentication();
});

function initSpotlightEffects() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const selector = '.cat-card-tile, .vehicle-type-card, .payment-method-card, .tech-type-card, .settings-card, .assigned-tech-card, .status-tracker-card, .nearby-technician-row, .quick-info-card, .offer-card, .review-card';
  const findSurface = target => target instanceof Element ? target.closest(selector) : null;

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const surface = findSurface(event.target);
    if (!surface || surface.contains(event.relatedTarget)) return;

    surface.classList.add('vme-spotlight-surface');
    if (surface.matches('.cat-card-tile, .vehicle-type-card')) surface.classList.add('vme-tilt-surface');
  });

  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const surface = findSurface(event.target);
    if (!surface) return;

    const bounds = surface.getBoundingClientRect();
    const offsetX = event.clientX - bounds.left;
    const offsetY = event.clientY - bounds.top;
    surface.style.setProperty('--spotlight-x', `${offsetX}px`);
    surface.style.setProperty('--spotlight-y', `${offsetY}px`);
    if (surface.classList.contains('vme-tilt-surface')) {
      surface.style.setProperty('--tilt-x', `${((offsetX / bounds.width) - 0.5) * 3}deg`);
      surface.style.setProperty('--tilt-y', `${(0.5 - (offsetY / bounds.height)) * 3}deg`);
    }
  });

  document.addEventListener('pointerout', event => {
    const surface = findSurface(event.target);
    if (!surface || surface.contains(event.relatedTarget)) return;
    surface.style.removeProperty('--tilt-x');
    surface.style.removeProperty('--tilt-y');
  });
}

// Toast System
const VME_ICON_NAMES = new Set([
  'banknote', 'battery-charging', 'bike', 'car', 'car-front', 'check',
  'clipboard', 'credit-card', 'eye', 'eye-off', 'fuel', 'globe', 'headphones', 'landmark',
  'link', 'lock-keyhole', 'map-pin', 'message-circle', 'mic', 'navigation', 'package', 'phone',
  'phone-off', 'send', 'settings-2', 'shield', 'siren', 'smartphone', 'snowflake', 'sparkles',
  'plus', 'star', 'tag', 'trash-2', 'triangle-alert', 'truck', 'user-round', 'wallet-cards', 'volume-2', 'wrench', 'zap'
]);

const VME_PORTRAIT_IMAGES = [
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80'
];

function renderIconImage(name, className = '') {
  const iconName = VME_ICON_NAMES.has(name) ? name : 'wrench';
  return `<img class="vme-icon-image ${escapeHTML(className)}" src="https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/${iconName}.svg" alt="" aria-hidden="true" loading="lazy">`;
}

function renderPortraitImage(source, className = '') {
  const portraitUrl = VME_PORTRAIT_IMAGES.includes(source) ? source : VME_PORTRAIT_IMAGES[0];
  return `<img class="vme-person-image ${escapeHTML(className)}" src="${portraitUrl}" alt="" aria-hidden="true" loading="lazy">`;
}

function getProfilePortrait(avatar) {
  const portraitIndex = ['👨‍💼', '👩‍💼', '👨‍🔧', '⚡👩‍🔧'].indexOf(avatar);
  return VME_PORTRAIT_IMAGES[portraitIndex] || VME_PORTRAIT_IMAGES[0];
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast-message';
  
  const iconNames = { success: 'check', error: 'triangle-alert', call: 'phone', info: 'sparkles' };
  const iconContainer = document.createElement('span');
  iconContainer.innerHTML = renderIconImage(iconNames[type] || iconNames.info, 'toast-icon');
  const messageElement = document.createElement('span');
  messageElement.textContent = message;
  toast.append(iconContainer, messageElement);
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

// ==========================================================================
// THEME CONTROLLER
// ==========================================================================
function initTheme() {
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const savedTheme = localStorage.getItem('vme_theme_v2') || 'dark';
  setTheme(savedTheme);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark';
      setTheme(newTheme);
    });
  }
}

function setTheme(theme) {
  state.theme = theme;
  localStorage.setItem('vme_theme_v2', theme);
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  
  if (theme === 'light') {
    document.body.classList.add('light-theme');
    if (themeToggleBtn) themeToggleBtn.innerHTML = '🌙';
  } else {
    document.body.classList.remove('light-theme');
    if (themeToggleBtn) themeToggleBtn.innerHTML = '☀️';
  }
}

// ==========================================================================
// NAVIGATION (Top Bar, Drawer, Base Bar)
// ==========================================================================
function initNavigation() {
  // Base Nav Items
  const baseNavItems = document.querySelectorAll('.base-nav-item');
  baseNavItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.dataset.view;
      if (targetView) {
        navigateTo(targetView);
      }
    });
  });

  // SOS Quick Floating Button
  const sosBtn = document.getElementById('baseSosBtn');
  if (sosBtn) {
    sosBtn.addEventListener('click', () => {
      state.bookingDraft.category = 'emergency';
      state.bookingStep = 1;
      navigateTo('service');
      showToast('Emergency SOS Mode Activated! Rapid dispatch ready.', 'error');
    });
  }

  // Drawer Open/Close
  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');
  const sideDrawer = document.getElementById('sideDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');

  function openDrawer() {
    sideDrawer.classList.add('active');
    drawerBackdrop.classList.add('active');
  }

  function closeDrawer() {
    sideDrawer.classList.remove('active');
    drawerBackdrop.classList.remove('active');
  }

  if (menuToggleBtn) menuToggleBtn.addEventListener('click', openDrawer);
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);

  const drawerLoginBtn = document.getElementById('drawerLoginBtn');
  if (drawerLoginBtn) {
    drawerLoginBtn.addEventListener('click', () => {
      closeDrawer();
      openAuthModal('login');
    });
  }

  // Drawer Menu Items
  const drawerMenuItems = document.querySelectorAll('.drawer-menu-item');
  drawerMenuItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.dataset.view;
      if (targetView) {
        navigateTo(targetView);
        closeDrawer();
      }
    });
  });

  // Drawer Logout Button
  const drawerLogoutBtn = document.getElementById('drawerLogoutBtn');
  if (drawerLogoutBtn) {
    drawerLogoutBtn.addEventListener('click', async () => {
      closeDrawer();
      await logout();
    });
  }

  // Brand Logo Click -> Go to Home
  const brandLogo = document.getElementById('brandLogoClick');
  if (brandLogo) {
    brandLogo.addEventListener('click', () => navigateTo('home'));
  }

  // Quick Account Pill -> Go to Profile
  const userQuickPill = document.getElementById('userQuickPill');
  if (userQuickPill) {
    userQuickPill.addEventListener('click', () => navigateTo('profile'));
  }
}

function navigateTo(viewId) {
  state.activeView = viewId;

  // Hide all view sections
  document.querySelectorAll('.app-view').forEach(view => {
    view.classList.remove('active');
  });

  // Show target view
  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) {
    targetView.classList.add('active');
  }

  // Update Base Nav active indicator
  document.querySelectorAll('.base-nav-item').forEach(item => {
    if (item.dataset.view === viewId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Specific view refresh hooks
  if (viewId === 'orders') renderOrdersList();
  if (viewId === 'profile') renderProfileView();
  if (viewId === 'vehicle') renderVehicleGarage();
  if (viewId === 'service') renderWizardStep();
  if (viewId === 'repair') renderRepairDiagnosticView();
  if (viewId === 'reviews') renderReviewsList();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Role Segment Switcher (Demo switcher between Customer, Mechanic, Electrician)
function initRoleSegmentSwitcher() {
  const roleSegBtns = document.querySelectorAll('.role-seg-btn');
  const roleBadgePill = document.getElementById('roleBadgePill');

  roleSegBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedRole = btn.dataset.role;
      setRole(selectedRole);
    });
  });

  if (roleBadgePill) {
    roleBadgePill.addEventListener('click', () => {
      if (state.isLoggedIn) return;
      // Rotate role
      if (state.userRole === 'customer') setRole('mechanic');
      else if (state.userRole === 'mechanic') setRole('electrician');
      else setRole('customer');
    });
  }
}

function setRole(role) {
  if (state.isLoggedIn && role !== state.currentUser.userType) {
    showToast('Your account does not have permission to use that role.', 'error');
    return;
  }

  state.userRole = role;

  // Update segmented buttons
  document.querySelectorAll('.role-seg-btn').forEach(btn => {
    if (btn.dataset.role === role) btn.classList.add('active');
    else btn.classList.remove('active');
  });

  // Update badge pill
  const roleBadgePill = document.getElementById('roleBadgePill');
  if (roleBadgePill) {
    let icon = '👤';
    let label = 'Customer Mode';
    if (role === 'mechanic') { icon = '👨‍🔧'; label = 'Mechanic'; }
    if (role === 'electrician') { icon = '⚡👨‍💻'; label = 'Electrician'; }
    roleBadgePill.innerHTML = `<span>${icon}</span> <span>${label}</span>`;
  }

  updateUIForRole();
  if (!state.isLoggedIn && state.activeView !== 'home') navigateTo('home');
  showToast(`Switched to ${role.toUpperCase()} mode!`, 'info');
}

function updateUIForRole() {
  const customerSections = document.querySelectorAll('.customer-only');
  const mechanicSections = document.querySelectorAll('.mechanic-only');
  const electricianSections = document.querySelectorAll('.electrician-only');
  document.querySelectorAll('.role-seg-btn').forEach(button => {
    button.disabled = state.isLoggedIn && button.dataset.role !== state.currentUser.userType;
  });

  if (state.userRole === 'customer') {
    customerSections.forEach(el => el.style.display = '');
    mechanicSections.forEach(el => el.style.display = 'none');
    electricianSections.forEach(el => el.style.display = 'none');
  } else if (state.userRole === 'mechanic') {
    customerSections.forEach(el => el.style.display = 'none');
    mechanicSections.forEach(el => el.style.display = '');
    electricianSections.forEach(el => el.style.display = 'none');
    renderMechanicDashboard();
  } else if (state.userRole === 'electrician') {
    customerSections.forEach(el => el.style.display = 'none');
    mechanicSections.forEach(el => el.style.display = 'none');
    electricianSections.forEach(el => el.style.display = '');
    renderElectricianDashboard();
  }
}

// Active Order Floating Banner on Home View
function renderActiveOrderBanner() {
  const container = document.getElementById('activeOrderBannerContainer');
  if (!container) return;

  if (state.activeOrder && state.activeOrder.status !== 'completed') {
    container.innerHTML = `
      <div class="active-order-floating-banner">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div class="banner-pulse-dot"></div>
          <div>
            <div style="font-weight: 700; font-size: 0.95rem; color: #fff;">
              ${state.activeOrder.status === 'submitted' ? 'Booking request submitted' : `Active Request: ${escapeHTML(state.activeOrder.problem)}`}
            </div>
            <div style="font-size: 0.8rem; color: var(--text-secondary);">
              Sent to <strong>${escapeHTML(state.activeOrder.technician.name)}</strong> (${escapeHTML(state.activeOrder.technician.role)})${state.activeOrder.status === 'submitted' ? ' · awaiting technician review' : ` • ETA: ${state.activeOrder.technician.etaMins} mins`}
            </div>
            ${state.activeOrder.isDemo ? '<div class="pay-desc">Demo tracking preview · no live dispatch</div>' : ''}
          </div>
        </div>
        <div style="display: flex; gap: 8px;">
          ${state.activeOrder.status === 'submitted' ? '' : `
          <button class="btn-primary" style="padding: 8px 16px; font-size: 0.85rem;" onclick="openInAppCall('${state.activeOrder.technician.name}', '${state.activeOrder.technician.role}')">
            ${renderIconImage('phone')} Direct Call
          </button>
          <button class="btn-secondary" style="padding: 8px 16px; font-size: 0.85rem;" onclick="openInAppChat()">
            ${renderIconImage('message-circle')} Live Chat
          </button>
          `}
          <button class="btn-secondary" style="padding: 8px 16px; font-size: 0.85rem;" onclick="navigateTo('orders')">
            ${renderIconImage('clipboard')} View Booking
          </button>
        </div>
      </div>
    `;
  } else {
    container.innerHTML = '';
  }
}

// ==========================================================================
// STEP-BY-STEP SERVICE BOOKING WIZARD (7 Detailed Steps)
// ==========================================================================
function initBookingWizard() {
  // Stepper Node Clicks
  const stepperNodes = document.querySelectorAll('.wizard-step-node');
  stepperNodes.forEach(node => {
    node.addEventListener('click', () => {
      const step = Number.parseInt(node.dataset.step, 10);
      // Allow going back to previous steps
      if (step < state.bookingStep || step === 1) {
        state.bookingStep = step;
        renderWizardStep();
      }
    });
  });

  // Wizard Footer Nav Buttons
  const nextBtn = document.getElementById('wizardNextBtn');
  const prevBtn = document.getElementById('wizardPrevBtn');

  if (nextBtn) {
    nextBtn.addEventListener('click', handleWizardNext);
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', handleWizardPrev);
  }

  const mediaInput = document.getElementById('serviceMediaInput');
  if (mediaInput) {
    mediaInput.addEventListener('change', handleComplaintPhotoSelection);
  }

  const registrationInput = document.getElementById('serviceRegistrationInput');
  if (registrationInput) {
    registrationInput.addEventListener('input', () => {
      state.bookingDraft.registrationNumber = registrationInput.value.trim();
    });
  }
}

function handleWizardNext() {
  const requirements = {
    1: [state.bookingDraft.vehicleType, 'Please select a vehicle type to proceed.'],
    2: [state.bookingDraft.brand && state.bookingDraft.model, 'Please select a Brand and Model.'],
    3: [state.bookingDraft.category, 'Please select a service category.'],
    4: [state.bookingDraft.problemId, 'Please select a service task.']
  };
  const requirement = requirements[state.bookingStep];
  if (requirement && !hasBookingSelection(...requirement)) return;
  if (state.bookingStep === 2 && state.bookingDraft.vehicleType.startsWith('ev_') &&
      !hasBookingSelection(state.bookingDraft.registrationNumber, 'Please enter the EV registration number.')) return;

  if (state.bookingStep === 6) {
    if (!prepareBookingPaymentStep()) return;
    completeBookingSubmission();
    return;
  }

  state.bookingStep += 1;
  renderWizardStep();
}

function hasBookingSelection(value, message) {
  if (value) return true;
  showToast(message, 'error');
  return false;
}

function revokeComplaintPhotoUrls() {
  state.bookingDraft.complaintPhotoUrls.forEach(url => URL.revokeObjectURL(url));
  state.bookingDraft.complaintPhotoUrls = [];
}

function handleComplaintPhotoSelection(event) {
  const files = Array.from(event.target.files || []);
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const invalidType = files.find(file => !allowedTypes.has(file.type));
  if (invalidType) {
    event.target.value = '';
    revokeComplaintPhotoUrls();
    state.bookingDraft.attachments = [];
    state.bookingDraft.complaintPhotos = [];
    renderComplaintPhotoPreview();
    showToast('Only JPG, PNG, or WebP complaint photos are allowed.', 'error');
    return;
  }
  if (files.length > 5) {
    event.target.value = '';
    revokeComplaintPhotoUrls();
    state.bookingDraft.attachments = [];
    state.bookingDraft.complaintPhotos = [];
    renderComplaintPhotoPreview();
    showToast('You can attach up to 5 complaint photos.', 'error');
    return;
  }
  const oversizedFile = files.find(file => file.size > 5 * 1024 * 1024);
  if (oversizedFile) {
    event.target.value = '';
    revokeComplaintPhotoUrls();
    state.bookingDraft.attachments = [];
    state.bookingDraft.complaintPhotos = [];
    renderComplaintPhotoPreview();
    showToast('Each complaint photo must be 5 MB or smaller.', 'error');
    return;
  }

  revokeComplaintPhotoUrls();
  state.bookingDraft.attachments = files.map(file => file.name);
  state.bookingDraft.complaintPhotos = files.map(file => ({ name: file.name, type: file.type, size: file.size }));
  state.bookingDraft.complaintPhotoUrls = files.map(file => URL.createObjectURL(file));
  renderComplaintPhotoPreview();
}

function renderComplaintPhotoPreview() {
  const preview = document.getElementById('servicePhotoPreview');
  if (!preview) return;

  if (!state.bookingDraft.complaintPhotoUrls.length) {
    preview.innerHTML = '<span class="complaint-photo-empty">No complaint photo selected.</span>';
    return;
  }

  preview.innerHTML = state.bookingDraft.complaintPhotoUrls.map((url, index) => `
    <figure class="complaint-photo-item">
      <img src="${url}" alt="Complaint photo ${index + 1}: ${escapeHTML(state.bookingDraft.complaintPhotos[index]?.name || 'vehicle issue')}">
      <figcaption>${escapeHTML(state.bookingDraft.complaintPhotos[index]?.name || `Photo ${index + 1}`)}</figcaption>
    </figure>
  `).join('');
}

function prepareBookingPaymentStep() {
  if (!state.isLoggedIn || state.currentUser.userType !== 'customer') {
    showToast('Sign in with a customer account to select a technician and submit a booking.', 'error');
    openAuthModal('login');
    return false;
  }

  const descInput = document.getElementById('serviceProblemDescInput');
  const locationInput = document.getElementById('serviceLocationInput');
  const registrationInput = document.getElementById('serviceRegistrationInput');
  const mediaInput = document.getElementById('serviceMediaInput');
  if (descInput) state.bookingDraft.problemDescription = descInput.value;
  if (locationInput) state.bookingDraft.location = locationInput.value.trim();
  if (registrationInput) state.bookingDraft.registrationNumber = registrationInput.value.trim();
  if (mediaInput && mediaInput.files.length) {
    state.bookingDraft.attachments = Array.from(mediaInput.files).map(file => file.name);
  }
  if (!hasBookingSelection(state.bookingDraft.location, 'Please enter a service location.')) return false;
  if (state.bookingDraft.vehicleType.startsWith('ev_') &&
      !hasBookingSelection(state.bookingDraft.registrationNumber, 'Please enter the EV registration number.')) return false;
  if (!hasBookingSelection(state.bookingDraft.attachments.length, 'Please take or select at least one complaint photo.')) return false;
  if (!state.nearbyTechnicians.some(technician => technician.id === state.selectedTechnicianId)) {
    showToast('Select a registered nearby technician to receive your booking.', 'error');
    return false;
  }

  const labor = getLaborRate();
  state.bookingDraft.laborCharge = labor.amount;
  state.bookingDraft.laborPeriod = labor.period;
  return true;
}

function handleWizardPrev() {
  if (state.bookingStep > 1) {
    state.bookingStep--;
    renderWizardStep();
  }
}

function renderWizardStep() {
  updateWizardStepper();
  updateWizardStepVisibility();
  updateWizardFooter();
  renderCurrentWizardStep();
}

function updateWizardStepper() {
  // Update Stepper indicators
  document.querySelectorAll('.wizard-step-node').forEach(node => {
    const step = Number.parseInt(node.dataset.step, 10);
    node.classList.toggle('active', step === state.bookingStep);
    node.classList.toggle('completed', step < state.bookingStep);
  });
}

function updateWizardStepVisibility() {
  document.querySelectorAll('.wizard-step-content').forEach(stepBody => {
    stepBody.classList.remove('active');
  });

  const activeStepBody = document.getElementById(`wizardStep${state.bookingStep}`);
  if (activeStepBody) {
    activeStepBody.classList.add('active');
  }
}

function updateWizardFooter() {
  const prevBtn = document.getElementById('wizardPrevBtn');
  const nextBtn = document.getElementById('wizardNextBtn');
  const wizardFooter = document.getElementById('wizardFooterNav');

  if (wizardFooter) wizardFooter.style.display = state.bookingStep === 7 ? 'none' : 'flex';
  if (state.bookingStep === 7) return;

  if (prevBtn) prevBtn.style.display = state.bookingStep === 1 ? 'none' : 'inline-flex';
  if (nextBtn) {
    nextBtn.innerHTML = state.bookingStep === 6
      ? `<span>Submit Booking & View Tracking</span> ${renderIconImage('sparkles')}`
      : '<span>Next Step</span> <span>→</span>';
  }
}

function renderCurrentWizardStep() {
  const renderers = {
    1: renderStep1VehicleTypes,
    2: renderStep2BrandsAndModels,
    3: renderStep3Categories,
    4: renderStep4Problems,
    5: renderStep5ReportAndLocation,
    6: renderStep6PaymentMethods,
    7: renderStep7Congratulations
  };
  renderers[state.bookingStep]?.();
}

// Step 1: Vehicle Types
function renderStep1VehicleTypes() {
  const grid = document.getElementById('vehicleTypesGrid');
  if (!grid) return;

  grid.innerHTML = VME_DATA.vehicleTypes.map(vt => {
    const isSelected = state.bookingDraft.vehicleType === vt.id;
    return `
      <div class="vehicle-type-card ${isSelected ? 'selected' : ''}" onclick="selectVehicleType('${vt.id}')">
        <div class="vt-icon">${renderIconImage(vt.icon, 'vehicle-type-icon')}</div>
        <div class="vt-title">${vt.name}</div>
        <div class="vt-desc">${vt.desc}</div>
      </div>
    `;
  }).join('');

}

function getVehicleCatalog(typeId) {
  const catalogType = ['petrol_hatchback', 'diesel_hatchback', 'petrol_sedan', 'diesel_sedan'].includes(typeId)
    ? 'cars'
    : typeId;
  return VME_DATA.catalog[catalogType] || {};
}

window.selectVehicleType = function(typeId) {
  state.bookingDraft.vehicleType = typeId;
  // Reset brand & model when type changes
  const catalog = getVehicleCatalog(typeId);
  const availableBrands = Object.keys(catalog);
  state.bookingDraft.brand = availableBrands[0] || '';
  const models = catalog[state.bookingDraft.brand] || [];
  state.bookingDraft.model = models[0] || '';

  // Auto assign technician preference based on vehicle type
  if (typeId.startsWith('ev_')) {
    state.bookingDraft.technicianType = 'electrician';
  } else {
    state.bookingDraft.technicianType = 'mechanic';
  }

  const firstTask = getApplicableServiceTasks(state.bookingDraft.category)[0];
  state.bookingDraft.problemId = firstTask?.id || '';
  state.bookingDraft.problemName = firstTask?.name || '';
  state.bookingDraft.evIssueId = '';
  state.bookingDraft.evIssueType = 'mechanical';
  state.bookingDraft.registrationNumber = '';
  renderStep1VehicleTypes();
};

// Step 2: Show all documented brands and their example models for the selected type.
function renderStep2BrandsAndModels() {
  const modelsGridContainer = document.getElementById('modelsGridContainer');
  const currentVehicleTypeBadge = document.getElementById('currentVehicleTypeBadge');

  const selectedTypeObj = VME_DATA.vehicleTypes.find(v => v.id === state.bookingDraft.vehicleType);
  if (currentVehicleTypeBadge && selectedTypeObj) {
    currentVehicleTypeBadge.innerHTML = `${renderIconImage(selectedTypeObj.icon, 'inline-type-icon')} ${escapeHTML(selectedTypeObj.name)}`;
  }

  const catalogForType = getVehicleCatalog(state.bookingDraft.vehicleType);
  const brands = Object.keys(catalogForType);
  const selectedBrandModels = catalogForType[state.bookingDraft.brand] || [];
  if (!selectedBrandModels.includes(state.bookingDraft.model)) {
    const firstBrandWithModels = brands.find(brand => catalogForType[brand].length > 0);
    state.bookingDraft.brand = firstBrandWithModels || '';
    state.bookingDraft.model = catalogForType[state.bookingDraft.brand]?.[0] || '';
  }

  if (modelsGridContainer) {
    modelsGridContainer.innerHTML = brands.map(brand => `
      <section class="brand-model-group">
        <h4 class="brand-model-heading">${brand}</h4>
        ${catalogForType[brand].length ? `<div class="brand-model-options">
          ${catalogForType[brand].map(model => {
            const isSelected = state.bookingDraft.brand === brand && state.bookingDraft.model === model;
            return `
              <button class="model-card-btn ${isSelected ? 'selected' : ''}" onclick="selectModel('${model}', '${brand}')">
                <span>${model}</span>
                <span>${isSelected ? renderIconImage('check') : ''}</span>
              </button>
            `;
          }).join('')}
        </div>` : '<p class="brand-model-empty">No example model is listed for this brand in the supplied data.</p>'}
      </section>
    `).join('');
  }

  const registrationInput = document.getElementById('serviceRegistrationInput');
  const registrationRequirement = document.getElementById('serviceRegistrationRequirement');
  const isEV = state.bookingDraft.vehicleType.startsWith('ev_');
  if (registrationInput) {
    registrationInput.value = state.bookingDraft.registrationNumber;
    registrationInput.required = isEV;
  }
  if (registrationRequirement) registrationRequirement.textContent = isEV ? '(required)' : '(optional)';
}

window.selectModel = function(model, brand) {
  state.bookingDraft.brand = brand;
  state.bookingDraft.model = model;
  renderStep2BrandsAndModels();
};

// Step 3: Service Categories (Emergency, Basic, Repair, Replace, Safety & Comfort)
function renderStep3Categories() {
  const grid = document.getElementById('categoriesSelectGrid');
  if (!grid) return;

  grid.innerHTML = VME_DATA.categories.map(cat => {
    const isSelected = state.bookingDraft.category === cat.id;
    return `
      <div class="category-select-card ${isSelected ? 'selected' : ''}" onclick="selectCategory('${cat.id}')">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <span class="category-select-icon">${renderIconImage(cat.icon)}</span>
          <span class="cat-badge-pill">${cat.badge}</span>
        </div>
        <div style="font-family: var(--font-heading); font-size: 1.15rem; font-weight: 700;">
          ${cat.name}
        </div>
        <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.4;">
          ${cat.desc}
        </div>
      </div>
    `;
  }).join('');

  const evCategoryReference = document.getElementById('evServiceCategoryReference');
  if (evCategoryReference) {
    const isEV = state.bookingDraft.vehicleType.startsWith('ev_');
    evCategoryReference.hidden = !isEV;
    if (isEV) {
      evCategoryReference.innerHTML = `
        <h4>EV service category guide</h4>
        <div class="ev-category-guide-grid">
          ${VME_EV_DATA.serviceCategories.map(category => `
            <article>
              <strong>${escapeHTML(category.name)}</strong>
              <p>${escapeHTML(category.purpose)}</p>
              <small>${escapeHTML(category.examples)}</small>
            </article>
          `).join('')}
        </div>
      `;
    }
  }
}

window.selectCategory = function(catId) {
  state.bookingDraft.category = catId;
  const tasks = getApplicableServiceTasks(catId);
  if (tasks.length > 0) {
    state.bookingDraft.problemId = tasks[0].id;
    state.bookingDraft.problemName = tasks[0].name;
  }
  renderStep3Categories();
};

window.startBookingWithCategory = function(catId) {
  state.bookingStep = 1;
  window.selectCategory(catId);
  navigateTo('service');
};

function getApplicableServiceTasks(categoryId) {
  const vehicleType = state.bookingDraft.vehicleType;
  const taskVehicleTypes = new Set([vehicleType]);
  if (['petrol_hatchback', 'diesel_hatchback', 'petrol_sedan', 'diesel_sedan'].includes(vehicleType)) {
    taskVehicleTypes.add('cars');
  }
  return (VME_DATA.serviceTasks[categoryId] || []).filter(task =>
    task.types.includes('all') || task.types.some(type => taskVehicleTypes.has(type))
  );
}

function getLaborRate(hour = Number(new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  hourCycle: 'h23'
}).format(new Date()))) {
  if (hour >= 6 && hour < 18) return { amount: 500, period: 'Day (6:00 AM–6:00 PM)' };
  if (hour >= 18) return { amount: 800, period: 'Night (6:00 PM–12:00 AM)' };
  return { amount: 1000, period: 'Midnight (12:00 AM–6:00 AM)' };
}

function getBookingLaborRate() {
  if (state.bookingDraft.laborCharge == null || !state.bookingDraft.laborPeriod) {
    const labor = getLaborRate();
    state.bookingDraft.laborCharge = labor.amount;
    state.bookingDraft.laborPeriod = labor.period;
  }
  return {
    amount: state.bookingDraft.laborCharge,
    period: state.bookingDraft.laborPeriod
  };
}

// Step 4: Display Exact Problems filtered for Category and Vehicle Type!
function renderStep4Problems() {
  const container = document.getElementById('problemsListContainer');
  const catSummary = document.getElementById('problemCategorySummary');
  const issueTypeSelector = document.getElementById('evIssueTypeSelector');
  const evIssueDetails = document.getElementById('evIssueDetails');
  const evSafetyGuidance = document.getElementById('evSafetyGuidance');
  const isEV = state.bookingDraft.vehicleType.startsWith('ev_');

  const selectedCategoryObj = VME_DATA.categories.find(c => c.id === state.bookingDraft.category);
  if (catSummary && selectedCategoryObj) {
    catSummary.innerHTML = `Category: <strong>${selectedCategoryObj.name}</strong> • Vehicle: <strong>${state.bookingDraft.brand} ${state.bookingDraft.model}</strong>`;
  }

  if (!container) return;

  if (issueTypeSelector) issueTypeSelector.hidden = !isEV;
  if (evIssueDetails) evIssueDetails.hidden = !isEV;
  if (evSafetyGuidance) evSafetyGuidance.hidden = true;

  if (isEV) {
    renderEVProblems(container, issueTypeSelector, evIssueDetails, evSafetyGuidance);
    return;
  }

  renderStandardProblems(container);
}

function renderEVProblems(container, issueTypeSelector, evIssueDetails, evSafetyGuidance) {
  const issueTypes = VME_EV_DATA.issueTypes;
  if (!issueTypes.some(type => type.id === state.bookingDraft.evIssueType)) {
    state.bookingDraft.evIssueType = 'mechanical';
  }

  if (issueTypeSelector) {
    issueTypeSelector.innerHTML = issueTypes.map(type => `
      <button type="button" class="${type.id === state.bookingDraft.evIssueType ? 'selected' : ''}"
        aria-pressed="${type.id === state.bookingDraft.evIssueType}"
        onclick="selectEVIssueType('${type.id}')">${escapeHTML(type.name)}</button>
    `).join('');
  }

  const issueRecords = VME_EV_DATA.vehicleIssues[state.bookingDraft.vehicleType]?.[state.bookingDraft.evIssueType] || [];
  const problems = issueRecords.map((record, index) => ({
    id: `ev_${state.bookingDraft.vehicleType}_${state.bookingDraft.evIssueType}_${index}`,
    name: record[0],
    complaint: record[1],
    serviceCategories: getEVServiceCategorySuggestions(record[0], record[1]),
    technicianType: state.bookingDraft.evIssueType === 'electrical' ? 'electrician' : 'mechanic'
  }));

  if (!problems.some(problem => problem.id === state.bookingDraft.evIssueId)) {
    state.bookingDraft.evIssueId = problems[0]?.id || '';
  }

  updateSelectedEVIssue(problems, evSafetyGuidance);
  renderEVIssueDetails(evIssueDetails);
  renderEVProblemCards(container, problems);
}

function updateSelectedEVIssue(problems, evSafetyGuidance) {
  const selectedIssue = problems.find(problem => problem.id === state.bookingDraft.evIssueId);
  if (!selectedIssue) return;

  state.bookingDraft.problemId = selectedIssue.id;
  state.bookingDraft.problemName = selectedIssue.name;
  state.bookingDraft.technicianType = selectedIssue.technicianType;
  const guidance = VME_EV_DATA.safetyGuidance.find(item =>
    item.match.test(`${selectedIssue.name} ${selectedIssue.complaint}`)
  );
  if (!evSafetyGuidance || !guidance) return;

  evSafetyGuidance.hidden = false;
  evSafetyGuidance.innerHTML = `<strong>Safety guidance:</strong> ${escapeHTML(guidance.action)}`;
}

function renderEVIssueDetails(evIssueDetails) {
  if (!evIssueDetails) return;

  evIssueDetails.innerHTML = `
    <details>
      <summary>EV service, reporting and safety reference</summary>
      <h4>Customer report fields</h4>
      <ul>${VME_EV_DATA.reportFields.map(([field, input]) => `<li><strong>${escapeHTML(field)}:</strong> ${escapeHTML(input)}</li>`).join('')}</ul>
      <h4>Safety and professional assignment</h4>
      <ul>${VME_EV_DATA.safetyGuidance.map(item => `<li>${escapeHTML(item.action)}</li>`).join('')}</ul>
      <h4>Implementation notes</h4>
      <ul>${VME_EV_DATA.implementationNotes.map(note => `<li>${escapeHTML(note)}</li>`).join('')}</ul>
    </details>
  `;
}

function renderEVProblemCards(container, problems) {
  container.innerHTML = problems.map(problem => {
    const isSelected = state.bookingDraft.evIssueId === problem.id;
    const categoryNames = problem.serviceCategories
      .map(id => VME_DATA.categories.find(category => category.id === id)?.name)
      .filter(Boolean);
    const specialist = problem.technicianType === 'electrician' ? 'EV electrician' : 'Mechanical technician';
    return `
      <div class="problem-card-item ${isSelected ? 'selected' : ''}" role="button" tabindex="0"
        data-ev-issue-id="${escapeHTML(problem.id)}">
        <div>
          <div style="font-weight: 600; font-size: 0.95rem; color: var(--text-main);">${escapeHTML(problem.name)}</div>
          <div class="prob-meta"><span>${escapeHTML(problem.complaint)}</span></div>
          <div class="ev-issue-meta">
            <span>Suggested service: ${categoryNames.map(escapeHTML).join(', ')}</span>
            <span>Suggested professional: ${escapeHTML(specialist)}</span>
          </div>
        </div>
        <div style="text-align: right; font-size: 0.75rem; color: var(--text-muted);">
          ${isSelected ? `${renderIconImage('check')} Selected` : 'Tap to select'}
        </div>
      </div>
    `;
  }).join('');

  bindSelectableProblemCards(container, '[data-ev-issue-id]', card => {
    window.selectEVIssue(card.dataset.evIssueId);
  });
}

function renderStandardProblems(container) {
  const problems = getApplicableServiceTasks(state.bookingDraft.category);
  if (problems.length === 0) {
    container.innerHTML = `<p style="color: var(--text-secondary);">No preset problems found for this combination. Please describe in next step.</p>`;
    return;
  }

  if (!problems.some(problem => problem.id === state.bookingDraft.problemId)) {
    state.bookingDraft.problemId = problems[0].id;
    state.bookingDraft.problemName = problems[0].name;
  }

  container.innerHTML = problems.map(prob => {
    const isSelected = state.bookingDraft.problemId === prob.id;
    return `
      <div class="problem-card-item ${isSelected ? 'selected' : ''}" role="button" tabindex="0"
        data-problem-id="${escapeHTML(prob.id)}" data-problem-name="${escapeHTML(prob.name)}">
        <div>
          <div style="font-weight: 600; font-size: 0.95rem; color: var(--text-main);">
            ${escapeHTML(prob.name)}
          </div>
          <div class="prob-meta">
            <span>Technician confirms work scope before starting</span>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.75rem; color: var(--text-muted);">${isSelected ? `${renderIconImage('check')} Selected` : 'Tap to select'}</div>
        </div>
      </div>
    `;
  }).join('');

  bindSelectableProblemCards(container, '[data-problem-id]', card => {
    window.selectProblem(card.dataset.problemId, card.dataset.problemName);
  });
}

function bindSelectableProblemCards(container, selector, onSelect) {
  container.querySelectorAll(selector).forEach(card => {
    const selectCard = () => onSelect(card);
    card.addEventListener('click', selectCard);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectCard();
      }
    });
  });
}

window.selectProblem = function(id, name) {
  state.bookingDraft.problemId = id;
  state.bookingDraft.problemName = name;
  renderStep4Problems();
};

window.selectEVIssueType = function(issueType) {
  if (!VME_EV_DATA.issueTypes.some(type => type.id === issueType)) return;
  state.bookingDraft.evIssueType = issueType;
  state.bookingDraft.evIssueId = '';
  renderStep4Problems();
};

window.selectEVIssue = function(issueId) {
  state.bookingDraft.evIssueId = issueId;
  renderStep4Problems();
};

function getEVServiceCategorySuggestions(name, complaint) {
  const issue = `${name} ${complaint}`;
  const categories = new Set(['repair']);
  if (/breakdown|brake failure|tyre puncture|loss of drive|vehicle loses drive|power loss|does not stop|not charging|does not charge|motor failure|motor does not|drive system fails|overheat|swelling/i.test(issue)) {
    categories.add('emergency');
  }
  if (/wear|damage|puncture|swelling|failure|fault|broken|worn/i.test(issue)) {
    categories.add('replace');
  }
  if (/inspection|diagnostic|sensor|warning|temperature|range|drains quickly|reading|communication/i.test(issue)) {
    categories.add('basic');
  }
  if (/brake|tyre|door|seat|window|wiper|camera|infotainment|air.condition|horn|lighting|dashboard|steering|suspension/i.test(issue)) {
    categories.add('safety_comfort');
  }
  return [...categories];
}

// Step 5: Report and Request (Location, Specialist Type, Problem Notes)
function renderStep5ReportAndLocation() {
  const locationInput = document.getElementById('serviceLocationInput');
  const descInput = document.getElementById('serviceProblemDescInput');
  const registrationInput = document.getElementById('serviceRegistrationInput');
  const mediaGroup = document.getElementById('serviceMediaGroup');
  const techMechanicCard = document.getElementById('techTypeMechanic');
  const techElectricianCard = document.getElementById('techTypeElectrician');
  const isEV = state.bookingDraft.vehicleType.startsWith('ev_');

  if (locationInput) locationInput.value = state.bookingDraft.location;
  if (descInput) descInput.value = state.bookingDraft.problemDescription;
  if (registrationInput) registrationInput.value = state.bookingDraft.registrationNumber;
  if (mediaGroup) mediaGroup.hidden = false;
  renderComplaintPhotoPreview();

  updateTechnicianTypeCards(techMechanicCard, techElectricianCard);
  void loadNearbyTechnicians();

  const technicianLabel = state.bookingDraft.technicianType === 'electrician'
    ? 'EV electrician'
    : 'mechanical technician';
  const evIssueSummary = isEV
    ? `<div style="font-size: 0.82rem; color: var(--text-secondary);">${escapeHTML(state.bookingDraft.evIssueType)} issue • ${technicianLabel}</div>`
    : '';

  // Selected Summary Pill
  const summaryBox = document.getElementById('step5SummaryBox');
  if (summaryBox) {
    const labor = getBookingLaborRate();
    summaryBox.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; font-weight: 700;">Selected Service</div>
          <div style="font-weight: 700; color: var(--text-main); font-size: 1.05rem;">${state.bookingDraft.problemName}</div>
          <div style="font-size: 0.82rem; color: var(--text-secondary);">${state.bookingDraft.brand} ${state.bookingDraft.model}</div>
          ${evIssueSummary}
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Labor charge · ${labor.period}</div>
          <div style="font-size: 1.1rem; font-weight: 800; color: var(--emerald);">₹${labor.amount}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">Parts/materials quoted separately</div>
        </div>
      </div>
    `;
  }
}

function updateTechnicianTypeCards(mechanicCard, electricianCard) {
  if (!mechanicCard || !electricianCard) return;

  const mechanicSelected = state.bookingDraft.technicianType === 'mechanic';
  mechanicCard.classList.toggle('selected', mechanicSelected);
  electricianCard.classList.toggle('selected', !mechanicSelected);
}

window.selectTechnicianType = function(type) {
  if (!['mechanic', 'electrician'].includes(type)) return;
  state.bookingDraft.technicianType = type;
  state.nearbyTechniciansKey = '';
  state.selectedTechnicianId = '';
  renderStep5ReportAndLocation();
};

async function loadNearbyTechnicians() {
  const container = document.getElementById('nearbyTechniciansList');
  if (!container) return;

  const { technicianType, lat, lng } = state.bookingDraft;
  const key = `${technicianType}:${lat}:${lng}`;
  if (state.nearbyTechniciansKey === key && state.nearbyTechniciansStatus !== 'idle') {
    renderNearbyTechnicians();
    return;
  }

  state.nearbyTechniciansKey = key;
  state.nearbyTechniciansStatus = 'loading';
  state.nearbyTechnicians = [];
  const requestId = ++state.nearbyTechniciansRequestId;
  renderNearbyTechnicians();

  const query = new URLSearchParams({ role: technicianType, lat: String(lat), lng: String(lng) });
  try {
    const result = await authApiRequest(`/api/technicians?${query}`);
    if (requestId !== state.nearbyTechniciansRequestId) return;
    state.nearbyTechnicians = result.technicians;
    if (!state.nearbyTechnicians.some(technician => technician.id === state.selectedTechnicianId)) {
      state.selectedTechnicianId = '';
    }
    state.nearbyTechniciansStatus = 'loaded';
  } catch (error) {
    if (requestId !== state.nearbyTechniciansRequestId) return;
    state.nearbyTechniciansStatus = 'error';
    state.nearbyTechniciansError = error.message;
  }
  renderNearbyTechnicians();
}

function renderNearbyTechnicians() {
  const container = document.getElementById('nearbyTechniciansList');
  if (!container) return;

  if (state.nearbyTechniciansStatus === 'loading') {
    container.innerHTML = '<p class="nearby-technicians-message">Searching registered technicians within 25 km…</p>';
    return;
  }
  if (state.nearbyTechniciansStatus === 'error') {
    container.innerHTML = `<p class="nearby-technicians-message">${escapeHTML(state.nearbyTechniciansError || 'Unable to load nearby technicians.')}</p>`;
    return;
  }
  if (!state.nearbyTechnicians.length) {
    container.innerHTML = `<p class="nearby-technicians-message">No registered ${state.bookingDraft.technicianType}s found within 25 km. Try another location or check back later.</p>`;
    return;
  }

  container.innerHTML = `
    <div class="nearby-technicians-heading">Registered ${state.bookingDraft.technicianType}s nearby</div>
    ${state.nearbyTechnicians.map(technician => `
      <div class="nearby-technician-row ${technician.id === state.selectedTechnicianId ? 'selected' : ''}">
        <div class="nearby-technician-details">
          <strong>${escapeHTML(technician.name)}</strong>
          <span>${escapeHTML(technician.workshopName || 'Registered VME technician')} · ${technician.experienceYears} years experience · ${technician.distanceKm.toFixed(1)} km away</span>
          <span>${escapeHTML(technician.city || 'Location not listed')}${technician.serviceAreaLimit ? ` · Service area: ${escapeHTML(technician.serviceAreaLimit)}` : ''}</span>
          <span>Specialties: ${escapeHTML(technician.specializations || 'Not listed')}</span>
        </div>
        <button type="button" class="${technician.id === state.selectedTechnicianId ? 'btn-primary' : 'btn-secondary'}"
          aria-pressed="${technician.id === state.selectedTechnicianId}"
          onclick="selectBookingTechnician('${escapeHTML(technician.id)}')">
          ${technician.id === state.selectedTechnicianId ? 'Selected' : 'Select'}
        </button>
      </div>
    `).join('')}
  `;
}

window.selectBookingTechnician = function(technicianId) {
  const technician = state.nearbyTechnicians.find(item => item.id === technicianId);
  if (!technician) {
    showToast('That technician is no longer available. Refresh the nearby list.', 'error');
    return;
  }
  state.selectedTechnicianId = technician.id;
  renderNearbyTechnicians();
};

window.detectCurrentGPS = function() {
  const locationInput = document.getElementById('serviceLocationInput');
  if (navigator.geolocation && state.permissions.locationPrivacy !== 'never') {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.bookingDraft.lat = pos.coords.latitude;
        state.bookingDraft.lng = pos.coords.longitude;
        state.nearbyTechniciansKey = '';
        state.selectedTechnicianId = '';
        const autoAddr = `Near GPS Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}, Bengaluru`;
        state.bookingDraft.location = autoAddr;
        if (locationInput) locationInput.value = autoAddr;
        void loadNearbyTechnicians();
        showToast('Live GPS location synchronized successfully!', 'success');
      },
      () => {
        // Fallback simulation
        const sampleAddr = 'Outer Ring Road, Kadubeesanahalli, Bengaluru, Karnataka 560103';
        state.bookingDraft.location = sampleAddr;
        state.nearbyTechniciansKey = '';
        state.selectedTechnicianId = '';
        if (locationInput) locationInput.value = sampleAddr;
        void loadNearbyTechnicians();
        showToast('Location pinpointed via network triangulation!', 'info');
      }
    );
  } else {
    const sampleAddr = '100 Feet Road, Indiranagar, Bengaluru, Karnataka';
    state.bookingDraft.location = sampleAddr;
    state.nearbyTechniciansKey = '';
    state.selectedTechnicianId = '';
    if (locationInput) locationInput.value = sampleAddr;
    void loadNearbyTechnicians();
    showToast('Location set from preset address.', 'info');
  }
};

// Step 6: Payment Methods
const PAYMENT_METHOD_LABELS = {
  upi_gpay: 'Google Pay (UPI)',
  upi_phonepe: 'PhonePe (UPI)',
  upi_paytm: 'Paytm UPI / Wallet',
  upi_bhim: 'BHIM UPI',
  card_debit: 'Debit Card',
  card_credit: 'Credit Card',
  netbanking: 'Indian Bank Net Banking',
  cash_on_request: 'Cash on Request'
};

const RAZORPAY_NETBANKING_BANKS = [
  ['AIRP', 'Airtel Payments Bank'],
  ['ALLA', 'Allahabad Bank'],
  ['AUBL', 'AU Small Finance Bank'],
  ['BARB_R', 'Bank of Baroda - Retail Banking'],
  ['BBKM', 'Bank of Bahrain and Kuwait'],
  ['BDBL', 'Bandhan Bank'],
  ['BKDN', 'Dena Bank'],
  ['BKID', 'Bank of India - Retail Banking'],
  ['CBIN', 'Central Bank of India'],
  ['CIUB', 'City Union Bank'],
  ['CNRB', 'Canara Bank'],
  ['CORP', 'Corporation Bank'],
  ['COSB', 'Cosmos Co-operative Bank'],
  ['CSBK', 'Catholic Syrian Bank'],
  ['DBSS', 'Development Bank of Singapore'],
  ['DCBL', 'DCB Bank'],
  ['DEUT', 'Deutsche Bank'],
  ['DLXB', 'Dhanlaxmi Bank'],
  ['ESAF', 'ESAF Small Finance Bank'],
  ['ESFB', 'Equitas Small Finance Bank'],
  ['FDRL', 'Federal Bank'],
  ['HDFC', 'HDFC Bank'],
  ['HSBC', 'HSBC'],
  ['IBKL', 'IDBI'],
  ['ICIC', 'ICICI Bank'],
  ['IDFB', 'IDFC FIRST Bank'],
  ['IDIB', 'Indian Bank'],
  ['INDB', 'Indusind Bank'],
  ['IOBA', 'Indian Overseas Bank'],
  ['JAKA', 'Jammu and Kashmir Bank'],
  ['JSBP', 'Janata Sahakari Bank (Pune)'],
  ['JSFB', 'Jana Small Finance Bank'],
  ['KARB', 'Karnataka Bank'],
  ['KCCB', 'The Kalupur Commercial Co-Operative Bank'],
  ['KJSB', 'Kalyan Janata Sahakari Bank'],
  ['KKBK', 'Kotak Mahindra Bank'],
  ['KVBL', 'Karur Vysya Bank'],
  ['LAVB_R', 'Lakshmi Vilas Bank - Retail Banking'],
  ['MAHB', 'Bank of Maharashtra'],
  ['MSNU', 'Mehsana Urban Bank'],
  ['NESF', 'North East Small Finance Bank'],
  ['NKGS', 'NKGSB Co-operative Bank'],
  ['NSPB', 'NSDL Payments Bank'],
  ['ORBC', 'Oriental Bank of Commerce'],
  ['PMCB', 'Punjab & Maharashtra Co-operative Bank'],
  ['PSIB', 'Punjab & Sind Bank'],
  ['PUNB_R', 'Punjab National Bank - Retail Banking'],
  ['RATN', 'RBL Bank'],
  ['SRCB', 'Saraswat Co-operative Bank'],
  ['SBBJ', 'State Bank of Bikaner and Jaipur'],
  ['SBHY', 'State Bank of Hyderabad'],
  ['SBIN', 'State Bank of India'],
  ['SBMY', 'State Bank of Mysore'],
  ['SBTR', 'State Bank of Travancore'],
  ['SCBL', 'Standard Chartered Bank'],
  ['SIBL', 'South Indian Bank'],
  ['STBP', 'State Bank of Patiala'],
  ['SURY', 'Suryoday Small Finance Bank'],
  ['SVCB', 'Shamrao Vithal Co-operative Bank'],
  ['SYNB', 'Syndicate Bank'],
  ['TJSB', 'Thane Janata Sahakari Bank'],
  ['TMBL', 'Tamilnadu Mercantile Bank'],
  ['TNSC', 'Tamilnadu State Apex Co-operative Bank'],
  ['UBIN', 'Union Bank of India'],
  ['UCBA', 'UCO Bank'],
  ['UTBI', 'United Bank of India'],
  ['UTIB', 'Axis Bank'],
  ['VARA', 'Varachha Co-operative Bank Limited'],
  ['YESB', 'Yes Bank']
];

const PAYMENT_METHODS = [
  { id: 'upi_gpay', icon: 'smartphone', title: 'Google Pay (UPI)', desc: 'Prototype option; payment processing is not enabled' },
  { id: 'upi_phonepe', icon: 'wallet-cards', title: 'PhonePe (UPI)', desc: 'Prototype option; payment processing is not enabled' },
  { id: 'upi_paytm', icon: 'wallet-cards', title: 'Paytm UPI / Wallet', desc: 'Prototype option; payment processing is not enabled' },
  { id: 'upi_bhim', icon: 'landmark', title: 'BHIM UPI', desc: 'Prototype option; payment processing is not enabled' },
  { id: 'card_debit', icon: 'credit-card', title: 'Debit Card', desc: 'Would be handled by a payment provider; not enabled' },
  { id: 'card_credit', icon: 'credit-card', title: 'Credit Card', desc: 'Would be handled by a payment provider; not enabled' },
  { id: 'netbanking', icon: 'landmark', title: 'Indian Bank Net Banking', desc: `${RAZORPAY_NETBANKING_BANKS.length} banks on Razorpay's published list; demo only` },
  { id: 'cash_on_request', icon: 'banknote', title: 'Cash on Request (Pay After)', desc: 'Prototype option; payment processing is not enabled' }
];

function renderPaymentMethodsPreview() {
  const preview = document.getElementById('paymentMethodsPreview');
  if (!preview) return;

  preview.innerHTML = PAYMENT_METHODS.map(method => `
    <div class="payment-preview-method">
      ${renderIconImage(method.icon)}
      <span>${method.title}</span>
    </div>
  `).join('');
}

window.viewCustomerPaymentMethods = function() {
  navigateTo('home');
  const paymentMethodsCard = document.getElementById('customerPaymentMethodsCard');
  if (!paymentMethodsCard) return;

  paymentMethodsCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  paymentMethodsCard.focus({ preventScroll: true });
};

function renderStep6PaymentMethods() {
  const grid = document.getElementById('paymentMethodsGrid');
  if (!grid) return;

  const labor = getBookingLaborRate();
  const quote = document.getElementById('laborQuoteSummary');
  if (quote) {
    quote.innerHTML = `<strong>Labor charge: ₹${labor.amount}</strong> · ${labor.period}<br>Parts/materials are separate and require your approval before work starts.`;
  }

  grid.innerHTML = `
    <p class="payment-demo-notice" role="note">
      Payment choices are for demonstration only. VME does not process payments here.
      Never enter card numbers, CVV, PINs, OTPs, or bank login details in VME.
    </p>
    ${PAYMENT_METHODS.map(m => {
    const isSelected = state.bookingDraft.paymentMethod === m.id;
    return `
      <div class="payment-method-card ${isSelected ? 'selected' : ''}" onclick="selectPaymentMethod('${m.id}')">
        <div class="pay-icon">${renderIconImage(m.icon)}</div>
        <div class="pay-info">
          <div class="pay-title">${m.title}</div>
          <div class="pay-desc">${m.desc}</div>
          ${m.id === 'netbanking' ? `
            <details class="supported-banks-list" onclick="event.stopPropagation()">
              <summary>Show all ${RAZORPAY_NETBANKING_BANKS.length} listed banks</summary>
              <ul>
                ${RAZORPAY_NETBANKING_BANKS.map(([code, name]) => `<li>${name} <span>(${code})</span></li>`).join('')}
              </ul>
              <p>Display-only list from <a href="https://razorpay.com/docs/payments/payment-methods/netbanking/" target="_blank" rel="noopener noreferrer">Razorpay's published documentation</a>. Actual availability may vary; VME does not process payments.</p>
            </details>
          ` : ''}
        </div>
        <div style="margin-left: auto; font-size: 1.1rem; color: var(--emerald);">
          ${isSelected ? '●' : '○'}
        </div>
      </div>
    `;
  }).join('')}
  `;

  const trackingPreview = document.getElementById('bookingTrackingPreview');
  if (trackingPreview) {
    trackingPreview.innerHTML = renderBookingTrackingTimeline({
      status: 'submitted',
      isDemo: true
    });
  }
}

function renderBookingTrackingTimeline(order) {
  const stages = [
    { status: 'submitted', label: 'Request submitted', description: 'Your booking request is recorded.' },
    { status: 'assigned', label: 'Technician assigned', description: 'Waiting for the technician to accept the request.' },
    { status: 'en_route', label: 'Technician en route', description: 'Live GPS location is not available in this prototype.' },
    { status: 'arrived', label: 'Technician arrived', description: 'Arrival and inspection status will appear here.' },
    { status: 'completed', label: 'Service completed', description: 'Completion status will appear here.' }
  ];
  const stageIndexByStatus = {
    submitted: 0,
    assigned: 1,
    accepted: 1,
    en_route: 2,
    arrived: 3,
    completed: 4
  };
  const activeStage = stageIndexByStatus[order.status] ?? 0;
  const statusLabel = order.isDemo
    ? 'Demo preview'
    : activeStage === 0 ? 'Awaiting technician review' : stages[activeStage].label;
  const notice = order.isDemo
    ? 'Sample stages only. This is not a live booking or GPS feed.'
    : 'Live technician GPS tracking is not available in this prototype.';

  return `
    <div class="status-tracker-card" role="status" aria-live="polite">
      <div style="font-weight: 700; font-size: 1rem; margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;">
        <span>Service tracking</span>
        <span style="font-size: 0.75rem; color: var(--amber); font-weight: 700;">${statusLabel}</span>
      </div>
      <p class="payment-demo-notice">${notice}</p>
      <div class="tracker-timeline">
        ${stages.map((stage, index) => {
    const className = order.status === 'completed' || index < activeStage
      ? 'completed'
      : index === activeStage ? 'active' : '';
    return `
          <div class="timeline-step ${className}">
            <div class="timeline-label">${index + 1}. ${stage.label}</div>
            <div class="timeline-desc">${stage.description}</div>
          </div>
        `;
  }).join('')}
      </div>
    </div>
  `;
}

window.selectPaymentMethod = function(methodId) {
  state.bookingDraft.paymentMethod = methodId;
  renderStep6PaymentMethods();
};

// Step 7: Complete Submission & Congratulations ("Thanks to customer / Congratulations")
async function completeBookingSubmission() {
  if (state.bookingSubmitting) return;
  if (!state.isLoggedIn) {
    openAuthModal('login');
    showToast('Sign in or create an account before submitting a booking.', 'error');
    return;
  }

  const selectedTechnician = state.nearbyTechnicians.find(technician =>
    technician.id === state.selectedTechnicianId
  );
  if (!selectedTechnician) {
    showToast('Select a registered nearby technician before submitting your booking.', 'error');
    state.bookingStep = 5;
    renderWizardStep();
    return;
  }

  const isEV = state.bookingDraft.vehicleType.startsWith('ev_');
  state.bookingSubmitting = true;
  const nextButton = document.getElementById('wizardNextBtn');
  if (nextButton) nextButton.disabled = true;
  try {
    const result = await authApiRequest('/api/bookings', {
      technicianId: selectedTechnician.id,
      technicianRole: state.bookingDraft.technicianType,
      vehicleType: state.bookingDraft.vehicleType,
      vehicleBrand: state.bookingDraft.brand,
      vehicleModel: state.bookingDraft.model,
      registrationNumber: state.bookingDraft.registrationNumber,
      serviceCategory: state.bookingDraft.category,
      problemId: state.bookingDraft.problemId,
      problemName: state.bookingDraft.problemName,
      issueType: isEV ? state.bookingDraft.evIssueType : null,
      problemDescription: state.bookingDraft.problemDescription,
      location: state.bookingDraft.location,
      latitude: state.bookingDraft.lat,
      longitude: state.bookingDraft.lng,
      paymentMethod: state.bookingDraft.paymentMethod,
      complaintPhotos: state.bookingDraft.complaintPhotos.map(photo => ({
        name: photo.name,
        type: photo.type,
        size: photo.size
      }))
    });
    const booking = result.booking;
    const technician = booking.technician;
    const assignedTech = {
      ...selectedTechnician,
      id: technician.id,
      name: technician.name,
      role: technician.role,
      workshop: technician.workshopName || 'Registered VME technician',
      experience: technician.experienceYears,
      city: technician.city || '',
      serviceAreaLimit: technician.serviceAreaLimit || '',
      specializations: technician.specializations || '',
      distanceKm: technician.distanceKm,
      avatar: '',
      etaMins: null
    };

    state.activeOrder = {
      id: booking.id,
      date: new Date(booking.createdAt).toLocaleString(),
      status: booking.status,
      serviceCompleted: false,
      requestStatus: 'Submitted',
      vehicle: `${state.bookingDraft.brand} ${state.bookingDraft.model}${state.bookingDraft.registrationNumber ? ` (${state.bookingDraft.registrationNumber})` : ''}`,
      category: VME_DATA.categories.find(category => category.id === state.bookingDraft.category)?.name || 'Service',
      problem: state.bookingDraft.problemName,
      issueType: isEV ? state.bookingDraft.evIssueType : null,
      registrationNumber: state.bookingDraft.registrationNumber,
      attachments: state.bookingDraft.complaintPhotos.map(photo => photo.name),
      complaintPhotos: state.bookingDraft.complaintPhotos.map(photo => ({ ...photo })),
      problemDescription: state.bookingDraft.problemDescription,
      laborCharge: booking.laborCharge,
      laborPeriod: booking.laborPeriod,
      technician: assignedTech,
      location: state.bookingDraft.location,
      paymentMethod: PAYMENT_METHOD_LABELS[state.bookingDraft.paymentMethod] || 'Demo payment method',
      paymentStatus: booking.paymentStatus,
      messages: [
        { sender: 'tech', text: `Your request for ${state.bookingDraft.problemName} has been delivered to the assigned technician.`, time: 'Just now' }
      ]
    };

    state.bookingStep = 7;
    renderWizardStep();
    renderActiveOrderBanner();
    document.querySelector('#wizardStep7 .status-tracker-card')?.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
    showToast('Booking submitted. Tracking status is shown below. Demo payment was not processed.', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    state.bookingSubmitting = false;
    if (nextButton) nextButton.disabled = false;
  }
}

function renderStep7Congratulations() {
  const container = document.getElementById('wizardStep7');
  if (!container || !state.activeOrder) return;

  const tech = state.activeOrder.technician;
  const serviceCompleted = state.activeOrder.serviceCompleted === true;
  const congratsTitle = serviceCompleted ? 'Congratulations - Service Completed!' : 'Congratulations & Thank You!';
  const congratsMessage = serviceCompleted
    ? 'Your vehicle service has been completed successfully. Thank you for trusting VME.'
    : 'Your request is submitted. Tracking status appears below and in Orders; live GPS tracking is not available in this prototype.';

  container.innerHTML = `
    <div class="congrats-card">
      <div class="congrats-icon-ring">${renderIconImage('sparkles')}</div>
      <h2 class="congrats-title">${congratsTitle}</h2>
      <p style="color: var(--text-secondary); max-width: 500px; margin: 0 auto 1.5rem auto;">
        ${congratsMessage}
      </p>

      <div class="congrats-order-badge">
        Booking Reference: ${state.activeOrder.id}
      </div>
      <div class="settings-card" style="max-width: 520px; margin: 1rem auto; text-align: left;">
        <strong>Labor charge: ₹${state.activeOrder.laborCharge}</strong> · ${state.activeOrder.laborPeriod}<br>
        Parts and materials are separate. The technician will confirm any required parts and get your approval before starting work.
      </div>
      <p class="payment-demo-notice" role="status" style="max-width: 520px; margin: 1rem auto; text-align: left;">
        <strong>Demo payment: Not processed — no money was charged.</strong><br>
        Selected method: ${escapeHTML(state.activeOrder.paymentMethod)}. No card or bank details were collected.
      </p>
      ${renderBookingTrackingTimeline(state.activeOrder)}
      <div class="settings-card complaint-photo-summary" style="max-width: 520px; margin: 1rem auto; text-align: left;">
        <strong>Complaint photos sent to ${escapeHTML(tech.role)}:</strong>
        <div>${state.activeOrder.attachments.map(name => escapeHTML(name)).join('<br>') || 'No photo attached'}</div>
      </div>

      <!-- Assigned Technician Card -->
      <div class="assigned-tech-card">
        <div style="font-size: 0.75rem; color: var(--primary-light); font-weight: 700; text-transform: uppercase;">
            Booking Assigned to Registered Specialist
        </div>
        <div class="tech-info-row">
          <div class="tech-avatar-circle">${tech.avatar ? renderPortraitImage(tech.avatar) : renderIconImage(tech.role === 'electrician' ? 'zap' : 'wrench')}</div>
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 1.15rem; color: var(--text-main);">${tech.name}</div>
            <div style="font-size: 0.82rem; color: var(--text-secondary);">${escapeHTML(tech.workshop || 'Registered VME technician')} · ${tech.experience} years experience</div>
            <div class="technician-profile-meta">${escapeHTML(tech.city || 'Location not listed')}${tech.serviceAreaLimit ? ` · Service area: ${escapeHTML(tech.serviceAreaLimit)}` : ''}</div>
            <div class="technician-profile-meta">Specialties: ${escapeHTML(tech.specializations || 'Not listed')}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 1rem; font-weight: 800; color: var(--primary-light);">Request sent</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">${tech.distanceKm} km away</div>
          </div>
        </div>

        <!-- Direct In-App Contact Buttons -->
        ${state.activeOrder.status === 'submitted' ? '' : `<div class="tech-action-buttons">
          <button class="btn-call-direct" onclick="openInAppCall('${tech.name}', '${tech.role}')">
            ${renderIconImage('phone')} Direct In-App Call
          </button>
          <button class="btn-chat-direct" onclick="openInAppChat()">
            ${renderIconImage('message-circle')} Direct In-App Chat
          </button>
        </div>`}
      </div>

      <div style="display: flex; justify-content: center; gap: 1rem; margin-top: 2rem;">
        <button class="btn-primary" onclick="navigateTo('orders')">
          ${renderIconImage('clipboard')} View Booking Details
        </button>
        <button class="btn-secondary" onclick="startNewBooking()">
          ${renderIconImage('plus')} Book Another Service
        </button>
      </div>
    </div>
  `;
}

window.startNewBooking = function() {
  state.bookingStep = 1;
  state.bookingDraft.laborCharge = null;
  state.bookingDraft.laborPeriod = null;
  navigateTo('service');
};

// ==========================================================================
// IN-APP VOIP DIRECT CALL (Calling directly in this app)
// ==========================================================================
function initInAppCall() {
  const callModal = document.getElementById('callModal');
  const callMuteBtn = document.getElementById('callMuteBtn');
  const callSpeakerBtn = document.getElementById('callSpeakerBtn');
  const callEndBtn = document.getElementById('callEndBtn');

  callModal?.addEventListener('close', resetInAppCallState);

  if (callMuteBtn) {
    callMuteBtn.addEventListener('click', () => {
      state.callMuted = !state.callMuted;
      callMuteBtn.classList.toggle('active', state.callMuted);
      showToast(state.callMuted ? 'Microphone muted' : 'Microphone unmuted', 'info');
    });
  }

  if (callSpeakerBtn) {
    callSpeakerBtn.addEventListener('click', () => {
      state.callSpeaker = !state.callSpeaker;
      callSpeakerBtn.classList.toggle('active', state.callSpeaker);
      showToast(state.callSpeaker ? 'Speakerphone ON' : 'Ear speaker active', 'info');
    });
  }

  if (callEndBtn) {
    callEndBtn.addEventListener('click', endInAppCall);
  }
}

window.openInAppCall = function(techName, techRole) {
  const modal = document.getElementById('callModal');
  const callerName = document.getElementById('callerNameText');
  const callerRole = document.getElementById('callerRoleText');
  const callTimer = document.getElementById('callTimerDisplay');

  if (callerName) callerName.textContent = techName || (state.activeOrder?.technician.name || 'Technician');
  if (callerRole) callerRole.textContent = `${techRole || (state.activeOrder?.technician.role || 'Partner')} • In-App Encrypted Call`;

  state.callActive = true;
  state.callTimerSec = 0;
  if (callTimer) callTimer.textContent = '00:00';

  if (modal && !modal.open) modal.showModal();
  if (modal) modal.classList.add('active');

  // Start Call Timer
  if (state.callTimerInterval) clearInterval(state.callTimerInterval);
  state.callTimerInterval = setInterval(() => {
    state.callTimerSec++;
    const mins = String(Math.floor(state.callTimerSec / 60)).padStart(2, '0');
    const secs = String(state.callTimerSec % 60).padStart(2, '0');
    if (callTimer) callTimer.textContent = `${mins}:${secs}`;
  }, 1000);

  showToast(`Connected in-app call with ${techName}!`, 'call');
};

function endInAppCall() {
  const modal = document.getElementById('callModal');
  if (modal?.open) modal.close();

  resetInAppCallState();
  showToast('In-app call ended.', 'info');
}

function resetInAppCallState() {
  const modal = document.getElementById('callModal');
  modal?.classList.remove('active');
  state.callActive = false;
  if (state.callTimerInterval) clearInterval(state.callTimerInterval);
  state.callTimerInterval = null;
}

// ==========================================================================
// IN-APP REAL-TIME CHAT (Messaging directly with technician)
// ==========================================================================
function initInAppChat() {
  const chatModal = document.getElementById('chatModal');
  const chatCloseBtn = document.getElementById('chatCloseBtn');
  const chatSendBtn = document.getElementById('chatSendBtn');
  const chatInputField = document.getElementById('chatInputField');
  const chatSendLocationBtn = document.getElementById('chatSendLocationBtn');

  chatModal?.addEventListener('close', () => chatModal.classList.remove('active'));

  if (chatCloseBtn) {
    chatCloseBtn.addEventListener('click', closeInAppChat);
  }

  if (chatSendBtn && chatInputField) {
    chatSendBtn.addEventListener('click', sendChatMessage);
    chatInputField.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendChatMessage();
    });
  }

  if (chatSendLocationBtn) {
    chatSendLocationBtn.addEventListener('click', shareChatLocation);
  }
}

window.openInAppChat = function() {
  const modal = document.getElementById('chatModal');
  if (modal && !modal.open) modal.showModal();
  if (modal) modal.classList.add('active');
  renderChatMessages();
};

function closeInAppChat() {
  const modal = document.getElementById('chatModal');
  if (modal?.open) modal.close();
}

function renderChatMessages() {
  const container = document.getElementById('chatMessagesBody');
  const chatHeaderName = document.getElementById('chatHeaderName');
  const chatHeaderRole = document.getElementById('chatHeaderRole');

  if (!container) return;

  const tech = state.activeOrder?.technician || VME_DATA.technicians[0];
  if (chatHeaderName) chatHeaderName.textContent = tech.name;
  if (chatHeaderRole) chatHeaderRole.textContent = `${tech.role} • Active Now`;
  const chatAvatar = document.querySelector('.chat-user-avatar');
  if (chatAvatar) chatAvatar.innerHTML = renderPortraitImage(tech.avatar);

  const messages = state.activeOrder?.messages || [
    { sender: 'tech', text: 'Hello! I am your assigned technician. How can I assist you?', time: 'Just now' }
  ];

  container.innerHTML = messages.map(m => {
    const isIncoming = m.sender === 'tech';
    return `
      <div class="chat-bubble ${isIncoming ? 'incoming' : 'outgoing'}">
        <div>${escapeHTML(m.text)}</div>
        <span class="chat-time">${escapeHTML(m.time)}</span>
      </div>
    `;
  }).join('');

  container.scrollTop = container.scrollHeight;
}

function sendChatMessage() {
  const input = document.getElementById('chatInputField');
  if (!input?.value.trim()) return;

  const text = input.value.trim();
  input.value = '';

  if (!state.activeOrder) {
    showToast('No active booking to chat with.', 'error');
    return;
  }

  // Push user message
  state.activeOrder.messages.push({
    sender: 'user',
    text: text,
    time: 'Just now'
  });
  renderChatMessages();

  // Simulated Technician Reply after 1.5 seconds
  setTimeout(() => {
    let reply = "Got it! I am carrying all the required diagnostic equipment and genuine replacement parts.";
    if (text.toLowerCase().includes('where') || text.toLowerCase().includes('eta')) {
      reply = `I am on Outer Ring Road, approximately ${state.activeOrder.technician.etaMins || 6} minutes away!`;
    } else if (text.toLowerCase().includes('location') || text.toLowerCase().includes('reach')) {
      reply = "Yes, your live GPS coordinates are visible right on my in-app technician radar screen.";
    }

    state.activeOrder.messages.push({
      sender: 'tech',
      text: reply,
      time: 'Just now'
    });
    renderChatMessages();
  }, 1500);
}

window.sendQuickChat = function(text) {
  const input = document.getElementById('chatInputField');
  if (input) {
    input.value = text;
    sendChatMessage();
  }
};

function shareChatLocation() {
  const locationMsg = `Shared Live Breakdown Coordinates: Lat 12.9260, Lng 77.6762 (${state.activeOrder?.location || 'Bengaluru'})`;
  if (state.activeOrder) {
    state.activeOrder.messages.push({
      sender: 'user',
      text: locationMsg,
      time: 'Just now'
    });
    renderChatMessages();
    showToast('Live GPS coordinates shared with technician!', 'success');

    setTimeout(() => {
      state.activeOrder.messages.push({
        sender: 'tech',
        text: 'Received your exact GPS coordinates! Route updated on my radar.',
        time: 'Just now'
      });
      renderChatMessages();
    }, 1200);
  }
}

// ==========================================================================
// IN-APP INTERACTIVE RADAR & LIVE GPS MAP
// ==========================================================================
function initLiveMapTracker() {
  // Can be initialized when orders view or map card is opened
}

function renderMapRadarCanvas() {
  const canvas = document.getElementById('liveRadarCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  // Clear background
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  // Draw Grid Lines (Street simulation)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Draw Main Highway / Route
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
  ctx.lineWidth = 4;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(80, 80);
  ctx.bezierCurveTo(width * 0.4, 100, width * 0.6, height * 0.5, width - 100, height - 90);
  ctx.stroke();
  ctx.setLineDash([]);

  // Customer Location (Green Target)
  const custX = width - 100;
  const custY = height - 90;
  ctx.beginPath();
  ctx.arc(custX, custY, 24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(custX, custY, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#10b981';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Inter';
  ctx.fillText('Your Location (Breakdown)', custX - 70, custY + 30);

  // Technician Moving Location (Blue Vehicle Icon)
  const techX = 140;
  const techY = 110;
  ctx.beginPath();
  ctx.arc(techX, techY, 20, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(2, 132, 199, 0.3)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(techX, techY, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 12px Inter';
  ctx.fillText('Technician En Route (2.1 km away)', techX - 40, techY - 20);
}

// ==========================================================================
// ORDERS VIEW (Active Ongoing & Past History)
// ==========================================================================
function initOrdersView() {
  // Sub-tabs: 'active' vs 'past'
  const activeTabBtn = document.getElementById('ordersTabActive');
  const pastTabBtn = document.getElementById('ordersTabPast');

  if (activeTabBtn && pastTabBtn) {
    activeTabBtn.addEventListener('click', () => {
      activeTabBtn.classList.add('active');
      pastTabBtn.classList.remove('active');
      renderOrdersList('active');
    });

    pastTabBtn.addEventListener('click', () => {
      pastTabBtn.classList.add('active');
      activeTabBtn.classList.remove('active');
      renderOrdersList('past');
    });
  }
}

function renderOrdersList(filter = 'active') {
  const container = document.getElementById('ordersListContainer');
  if (!container) return;

  const activeTabBtn = document.getElementById('ordersTabActive');
  const pastTabBtn = document.getElementById('ordersTabPast');
  if (activeTabBtn) activeTabBtn.classList.toggle('active', filter === 'active');
  if (pastTabBtn) pastTabBtn.classList.toggle('active', filter === 'past');

  if (filter === 'active') {
    if (!state.activeOrder || state.activeOrder.status === 'completed') {
      container.innerHTML = `
        <div style="text-align: center; padding: 3rem 1rem; color: var(--text-secondary);">
          <div class="empty-orders-icon">${renderIconImage('check')}</div>
          <h3>No Active Bookings Right Now</h3>
          <p style="margin-top: 6px;">Need emergency breakdown assistance or general servicing?</p>
          <button class="btn-primary" style="margin-top: 1.5rem;" onclick="navigateTo('service')">
            Book New Service
          </button>
        </div>
      `;
      return;
    }

    const order = state.activeOrder;
    const tech = order.technician;

    if (order.status === 'submitted') {
      container.innerHTML = `
        <article class="booking-wizard-card">
          <span class="cat-badge-pill">● REQUEST SENT · AWAITING TECHNICIAN</span>
          <h2>${escapeHTML(order.problem)}</h2>
          <p><strong>Booking:</strong> ${escapeHTML(order.id)}</p>
          <p><strong>Vehicle:</strong> ${escapeHTML(order.vehicle)}</p>
          <p><strong>Assigned ${escapeHTML(tech.role)}:</strong> ${escapeHTML(tech.name)} · ${escapeHTML(tech.workshop || 'Registered VME technician')}</p>
          <p><strong>Experience:</strong> ${tech.experience} years</p>
          <p><strong>City / service area:</strong> ${escapeHTML(tech.city || 'Not listed')}${tech.serviceAreaLimit ? ` · ${escapeHTML(tech.serviceAreaLimit)}` : ''}</p>
          <p><strong>Specialties:</strong> ${escapeHTML(tech.specializations || 'Not listed')}</p>
          <p><strong>Service location:</strong> ${escapeHTML(order.location)}</p>
          <p><strong>Issue details:</strong> ${escapeHTML(order.problemDescription || 'No additional notes')}</p>
          <p><strong>Complaint photos:</strong> ${order.attachments.map(name => escapeHTML(name)).join(', ')}</p>
          <p>Request is stored and visible only to you and the assigned technician. Live tracking is not available until the technician accepts.</p>
          ${renderBookingTrackingTimeline(order)}
        </article>
      `;
      return;
    }

    container.innerHTML = `
      <div class="booking-wizard-card" style="margin-bottom: 2rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 1.25rem;">
          <div>
            <span class="cat-badge-pill" style="background: rgba(16, 185, 129, 0.2); color: var(--emerald);">● ACTIVE DISPATCH</span>
            <h2 style="font-size: 1.35rem; font-weight: 800; margin-top: 6px;">${order.problem}</h2>
            <div style="font-size: 0.85rem; color: var(--text-secondary);">${order.vehicle} • ID: ${order.id}</div>
            <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 6px;">
              Complaint photos shared with ${escapeHTML(order.technician.role)}: ${order.attachments?.length || 0}
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 1.25rem; font-weight: 800; color: var(--emerald);">${order.laborCharge == null ? 'Labor quote pending' : `₹${order.laborCharge} labor`}</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">${order.laborPeriod || 'Parts/materials quoted separately'}</div>
          </div>
        </div>

        <!-- In-App Interactive Radar Map -->
        ${order.isDemo ? '<p class="payment-demo-notice" role="note">This is a sample booking. The map, ETA, and distance are not live technician data.</p>' : ''}
        <div class="live-map-card">
          <div class="map-overlay-eta">
            <div>
              <div style="font-size: 0.7rem; color: var(--text-secondary); text-transform: uppercase;">Sample Arrival</div>
              <div class="map-eta-time">${tech.etaMins} Mins</div>
            </div>
            <div style="width: 1px; height: 30px; background: var(--border-color);"></div>
            <div>
              <div style="font-size: 0.7rem; color: var(--text-secondary); text-transform: uppercase;">Sample Distance</div>
              <div style="font-weight: 700; color: #fff;">${tech.distanceKm} km</div>
            </div>
          </div>
          <canvas id="liveRadarCanvas" width="800" height="380" class="map-viewport"></canvas>
        </div>
        ${renderBookingTrackingTimeline(order)}

        <!-- Assigned Technician Quick Bar with Direct Calling & Chat -->
        <div class="assigned-tech-card" style="margin-top: 1.5rem; max-width: 100%;">
          <div class="tech-info-row">
            <div class="tech-avatar-circle">${renderPortraitImage(tech.avatar)}</div>
            <div style="flex: 1;">
              <div style="font-size: 1.1rem; font-weight: 700;">${tech.name} (${tech.role})</div>
              <div style="font-size: 0.82rem; color: var(--text-secondary);">${tech.workshop}</div>
              <div style="font-size: 0.8rem; color: var(--amber);">${renderIconImage('star', 'rating-star')} ${tech.rating} Verified Specialist</div>
            </div>
            <div style="display: flex; gap: 8px;">
              <button class="btn-primary" style="padding: 10px 16px;" onclick="openInAppCall('${tech.name}', '${tech.role}')">
                ${renderIconImage('phone')} Direct Call
              </button>
              <button class="btn-secondary" style="padding: 10px 16px;" onclick="openInAppChat()">
                ${renderIconImage('message-circle')} Live Chat
              </button>
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 1.5rem;">
          <button class="btn-secondary" style="color: var(--danger); border-color: rgba(239, 68, 68, 0.3);" onclick="cancelActiveOrder()">
            Cancel Request
          </button>
          <button class="btn-secondary" onclick="simulateTechnicianArrived()">
            Complete Service
          </button>
        </div>
      </div>
    `;

    setTimeout(renderMapRadarCanvas, 50);
  } else {
    // Past Orders
    container.innerHTML = state.pastOrders.map(po => `
      <div class="problem-card-item" style="margin-bottom: 1rem; cursor: default;">
        <div style="display: flex; gap: 14px; align-items: center;">
          <div class="tech-avatar-circle">${renderPortraitImage(po.technician.avatar)}</div>
          <div>
            <div style="font-weight: 700; font-size: 1rem; color: var(--text-main);">${po.problem}</div>
            <div style="font-size: 0.82rem; color: var(--text-secondary);">${po.vehicle} • ${po.date}</div>
            <div style="font-size: 0.78rem; color: var(--emerald); margin-top: 4px;">Technician: ${po.technician.name} (${po.technician.role})</div>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-weight: 800; color: var(--text-main); font-size: 1.1rem;">${po.cost}</div>
          <div style="font-size: 0.75rem; color: var(--amber);">${renderIconImage('star', 'rating-star')} ${po.ratingGiven}.0 Rated</div>
          <button class="btn-secondary" style="padding: 4px 10px; font-size: 0.75rem; margin-top: 6px;" onclick="downloadInvoice('${po.invoiceId}')">
            ${renderIconImage('clipboard')} Invoice
          </button>
        </div>
      </div>
    `).join('');
  }
}

window.cancelActiveOrder = function() {
  if (confirm('Are you sure you want to cancel this service request?')) {
    state.activeOrder = null;
    renderOrdersList('active');
    renderActiveOrderBanner();
    showToast('Service request cancelled.', 'info');
  }
};

window.simulateTechnicianArrived = function() {
  if (state.activeOrder) {
    state.activeOrder.status = 'completed';
    state.activeOrder.serviceCompleted = true;
    // Move to past orders
    state.pastOrders.unshift({
      id: state.activeOrder.id,
      date: 'Today',
      status: 'completed',
      vehicle: state.activeOrder.vehicle,
      category: state.activeOrder.category,
      problem: state.activeOrder.problem,
      technician: {
        name: state.activeOrder.technician.name,
        role: state.activeOrder.technician.role,
        avatar: state.activeOrder.technician.avatar
      },
      cost: state.activeOrder.laborCharge == null ? 'Labor quote pending' : `₹${state.activeOrder.laborCharge} labor`,
      ratingGiven: 5,
      invoiceId: `INV-${Date.now().toString().slice(-6)}`
    });

    state.bookingStep = 7;
    renderOrdersList('past');
    renderActiveOrderBanner();
    navigateTo('service');
    renderWizardStep();
    showToast('Service successfully completed! Thank you for trusting VME.', 'success');
  }
};

window.downloadInvoice = function(invId) {
  showToast(`Downloading digital tax invoice ${invId}...`, 'success');
};

// ==========================================================================
// OFFERS & PROMOTIONS VIEW
// ==========================================================================
function initOffersView() {
  const container = document.getElementById('offersGridContainer');
  if (!container) return;

  if (VME_DATA.offers.length === 0) {
    container.innerHTML = `
      <div class="settings-card" style="grid-column: 1 / -1;">
        <div style="font-weight: 700; margin-bottom: 6px;">No promotions are currently available</div>
        <div style="color: var(--text-secondary);">
          Labor is charged by time of booking. Parts and materials are quoted separately and require your approval before work starts.
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = VME_DATA.offers.map(off => `
    <div class="cat-card-tile" style="border-left: 4px solid var(--amber);">
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <span class="cat-badge-pill" style="background: rgba(245, 158, 11, 0.2); color: var(--amber);">${off.badge}</span>
        <span style="font-weight: 800; font-size: 1.1rem; color: var(--primary-light);">${off.discount}</span>
      </div>
      <div class="cat-tile-title">${off.title}</div>
      <div class="cat-tile-desc">${off.desc}</div>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 1rem;">
        <span style="font-family: monospace; font-size: 0.95rem; font-weight: 700; color: var(--text-main); background: var(--bg-input); padding: 4px 10px; border-radius: var(--radius-sm); border: 1px dashed var(--border-color);">
          ${off.code}
        </span>
        <button class="btn-primary" style="padding: 6px 14px; font-size: 0.82rem;" onclick="applyOfferCode('${off.code}')">
          Apply Offer
        </button>
      </div>
    </div>
  `).join('');
}

window.applyOfferCode = function(code) {
  state.bookingDraft.appliedOffer = code;
  showToast(`Coupon code ${code} applied successfully!`, 'success');
  navigateTo('service');
};

// ==========================================================================
// REVIEWS VIEW
// ==========================================================================
function initReviewsView() {
  renderReviewsList();
}

function renderReviewsList() {
  const container = document.getElementById('reviewsListContainer');
  if (!container) return;

  container.innerHTML = VME_DATA.reviews.map(rev => `
    <div class="settings-card" style="margin-bottom: 1.25rem;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
        <div>
          <div style="font-weight: 700; font-size: 1rem; color: var(--text-main); display: flex; align-items: center; gap: 8px;">
            ${rev.author} <span style="font-size: 0.72rem; color: var(--emerald); background: rgba(16, 185, 129, 0.15); padding: 2px 6px; border-radius: 4px;">${renderIconImage('check')} Verified Customer</span>
          </div>
          <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 2px;">
            ${rev.vehicle} • Serviced by <strong>${rev.techName}</strong>
          </div>
        </div>
        <div style="color: var(--amber); font-size: 0.95rem; font-weight: 700;">
          ${Array.from({ length: rev.rating }, () => renderIconImage('star', 'rating-star')).join('')}
        </div>
      </div>
      <p style="font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5;">
        "${rev.comment}"
      </p>
      <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 8px;">
        Reviewed ${rev.date}
      </div>
    </div>
  `).join('');
}

window.submitNewReview = function() {
  const authorInput = document.getElementById('reviewAuthorInput');
  const vehicleInput = document.getElementById('reviewVehicleInput');
  const commentInput = document.getElementById('reviewCommentInput');

  if (!authorInput || !commentInput || !authorInput.value || !commentInput.value) {
    showToast('Please fill out your name and review experience.', 'error');
    return;
  }

  VME_DATA.reviews.unshift({
    id: `REV-${Date.now()}`,
    author: authorInput.value,
    vehicle: vehicleInput ? vehicleInput.value : 'Personal Vehicle',
    techName: 'VME Certified Specialist',
    rating: 5,
    date: 'Just now',
    comment: commentInput.value,
    verified: true
  });

  authorInput.value = '';
  commentInput.value = '';
  renderReviewsList();
  showToast('Thank you for rating your service experience!', 'success');
};

// ==========================================================================
// VEHICLE GARAGE VIEW (Manage My Vehicles)
// ==========================================================================
function initVehicleGarage() {
  renderVehicleGarage();
  const typeGrid = document.getElementById('addVehicleTypesGrid');
  const brandModelGrid = document.getElementById('addVehicleBrandModelGrid');
  const registrationInput = document.getElementById('addVehicleRegistrationNumber');
  const addVehicleForm = document.getElementById('addVehicleForm');
  const addVehicleDialog = document.getElementById('addVehicleModal');
  if (!typeGrid || !brandModelGrid || !registrationInput || !addVehicleForm || !addVehicleDialog) return;

  renderAddVehicleTypeOptions();
  typeGrid.addEventListener('click', event => {
    const typeButton = event.target.closest('[data-add-vehicle-type]');
    if (typeButton) selectAddVehicleType(typeButton.dataset.addVehicleType);
  });
  brandModelGrid.addEventListener('click', event => {
    const modelButton = event.target.closest('[data-add-vehicle-model]');
    if (modelButton) selectAddVehicleModel(modelButton.dataset.addVehicleBrand, modelButton.dataset.addVehicleModel);
  });
  registrationInput.addEventListener('input', event => {
    state.addVehicleDraft.regNumber = event.target.value;
    updateAddVehicleSubmitButton();
  });
  addVehicleForm.addEventListener('submit', handleAddVehicleSubmit);
  addVehicleDialog.addEventListener('close', () => addVehicleDialog.classList.remove('active'));
  addVehicleDialog.addEventListener('click', event => {
    if (event.target === addVehicleDialog) addVehicleDialog.close();
  });
}

function renderAddVehicleTypeOptions() {
  const grid = document.getElementById('addVehicleTypesGrid');
  if (!grid) return;

  grid.innerHTML = VME_DATA.vehicleTypes.map(type => `
    <button class="vehicle-type-card ${state.addVehicleDraft.type === type.id ? 'selected' : ''}" type="button"
      data-add-vehicle-type="${escapeHTML(type.id)}" aria-pressed="${state.addVehicleDraft.type === type.id}">
      <span class="vt-icon">${renderIconImage(type.icon, 'vehicle-type-icon')}</span>
      <span class="vt-title">${escapeHTML(type.name)}</span>
      <span class="vt-desc">${escapeHTML(type.desc)}</span>
    </button>
  `).join('');
}

function selectAddVehicleType(typeId) {
  state.addVehicleDraft = { type: typeId, brand: '', model: '', regNumber: '' };
  const registrationInput = document.getElementById('addVehicleRegistrationNumber');
  const registrationGroup = document.getElementById('addVehicleRegistrationGroup');
  if (registrationInput) registrationInput.value = '';
  if (registrationGroup) registrationGroup.hidden = true;
  renderAddVehicleTypeOptions();
  renderAddVehicleBrandModels();
}

function renderAddVehicleBrandModels() {
  const group = document.getElementById('addVehicleBrandModelGroup');
  const grid = document.getElementById('addVehicleBrandModelGrid');
  if (!group || !grid) return;

  const catalog = getVehicleCatalog(state.addVehicleDraft.type);
  const brands = Object.keys(catalog);
  group.hidden = brands.length === 0;
  grid.innerHTML = brands.map(brand => `
    <section class="brand-model-group">
      <h4 class="brand-model-heading">${escapeHTML(brand)}</h4>
      <div class="brand-model-options">
        ${catalog[brand].map(model => {
          const selected = state.addVehicleDraft.brand === brand && state.addVehicleDraft.model === model;
          return `
            <button class="model-card-btn ${selected ? 'selected' : ''}" type="button"
              data-add-vehicle-brand="${escapeHTML(brand)}" data-add-vehicle-model="${escapeHTML(model)}"
              aria-pressed="${selected}">
              <span>${escapeHTML(model)}</span>
              ${selected ? renderIconImage('check') : ''}
            </button>
          `;
        }).join('')}
      </div>
    </section>
  `).join('');
  updateAddVehicleSubmitButton();
}

function selectAddVehicleModel(brand, model) {
  state.addVehicleDraft.brand = brand;
  state.addVehicleDraft.model = model;
  const registrationGroup = document.getElementById('addVehicleRegistrationGroup');
  if (registrationGroup) registrationGroup.hidden = false;
  renderAddVehicleBrandModels();
}

function updateAddVehicleSubmitButton() {
  const submitButton = document.getElementById('addVehicleSubmitButton');
  if (submitButton) {
    submitButton.disabled =
      !state.addVehicleDraft.type ||
      !state.addVehicleDraft.brand ||
      !state.addVehicleDraft.model ||
      !state.addVehicleDraft.regNumber.trim();
  }
}

function handleAddVehicleSubmit(event) {
  event.preventDefault();
  const { type, brand, model, regNumber } = state.addVehicleDraft;
  const models = getVehicleCatalog(type)[brand] || [];

  if (!models.includes(model)) {
    showToast('Choose a model from the selected vehicle brand.', 'error');
    return;
  }

  const registrationNumber = regNumber.trim();
  if (!registrationNumber) {
    showToast('Enter the vehicle registration number.', 'error');
    return;
  }

  const vehicleType = VME_DATA.vehicleTypes.find(item => item.id === type);
  state.vehicles.push({
    id: `v_${Date.now()}`,
    type,
    typeName: vehicleType.name,
    brand,
    model,
    regNumber: registrationNumber,
    year: '',
    batteryHealth: 'Not recorded',
    lastService: 'Not recorded'
  });

  renderVehicleGarage();
  closeAddVehicleModal();
  showToast('Vehicle added to your VME Garage.', 'success');
}

function renderVehicleGarage() {
  const container = document.getElementById('garageVehiclesList');
  if (!container) return;

  container.innerHTML = state.vehicles.map(v => {
    const savedDetails = [
      v.regNumber ? `Reg: <strong>${escapeHTML(v.regNumber)}</strong>` : '',
      v.year ? `Year: ${escapeHTML(v.year)}` : ''
    ].filter(Boolean).join(' • ') || escapeHTML(v.typeName || 'Vehicle');

    return `
      <div class="settings-card" style="margin-bottom: 1.25rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div style="font-size: 2.2rem;">
              ${renderIconImage(v.type.startsWith('ev_') ? 'battery-charging' : 'car-front')}
            </div>
            <div>
              <div style="font-size: 1.15rem; font-weight: 800; color: var(--text-main);">${escapeHTML(v.brand)} ${escapeHTML(v.model)}</div>
              <div style="font-size: 0.82rem; color: var(--text-secondary);">${savedDetails}</div>
              <div style="font-size: 0.78rem; color: var(--primary-light); margin-top: 4px;">Diagnostics: ${escapeHTML(v.batteryHealth)} • Last Serviced: ${escapeHTML(v.lastService)}</div>
            </div>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn-primary" style="padding: 8px 14px; font-size: 0.82rem;" onclick="bookForVehicle('${escapeHTML(v.id)}')">
              Book Service
            </button>
            <button class="btn-secondary" style="padding: 8px 12px; font-size: 0.82rem;" onclick="removeVehicle('${escapeHTML(v.id)}')">
              Remove
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

window.bookForVehicle = function(vehicleId) {
  const v = state.vehicles.find(item => item.id === vehicleId);
  if (v) {
    state.bookingDraft.vehicleType = v.type;
    state.bookingDraft.brand = v.brand;
    state.bookingDraft.model = v.model;
    state.bookingDraft.registrationNumber = v.regNumber || '';
    state.bookingDraft.evIssueId = '';
    state.bookingDraft.evIssueType = 'mechanical';
    state.bookingStep = 3; // Jump directly to categories
    navigateTo('service');
    showToast(`Initiating booking for your ${v.brand} ${v.model}`, 'info');
  }
};

window.addNewVehicleModal = function() {
  const dialog = document.getElementById('addVehicleModal');
  const form = document.getElementById('addVehicleForm');
  if (!dialog || !form) return;

  form.reset();
  state.addVehicleDraft = { type: '', brand: '', model: '', regNumber: '' };
  const registrationGroup = document.getElementById('addVehicleRegistrationGroup');
  if (registrationGroup) registrationGroup.hidden = true;
  renderAddVehicleTypeOptions();
  renderAddVehicleBrandModels();
  updateAddVehicleSubmitButton();
  dialog.showModal();
  dialog.classList.add('active');
};

window.closeAddVehicleModal = function() {
  const dialog = document.getElementById('addVehicleModal');
  if (dialog?.open) dialog.close();
  dialog?.classList.remove('active');
};

window.removeVehicle = function(vehicleId) {
  if (confirm('Are you sure you want to remove this vehicle from your garage?')) {
    state.vehicles = state.vehicles.filter(v => v.id !== vehicleId);
    renderVehicleGarage();
    showToast('Vehicle removed from garage.', 'info');
  }
};

// ==========================================================================
// REPAIR & DIAGNOSTIC DIRECT VIEW
// ==========================================================================
function renderRepairDiagnosticView() {
  // Pre-sets booking wizard directly to Repair category and opens
  state.bookingDraft.category = 'repair';
  state.bookingStep = 1;
}

// ==========================================================================
// PROFILE VIEW & EDIT PROFILE
// ==========================================================================
function renderProfileView() {
  const u = state.currentUser;
  
  // Set Profile Fields in DOM
  const nameEl = document.getElementById('profileHeaderName');
  const userTagEl = document.getElementById('profileHeaderUsername');
  const avatarEl = document.getElementById('profileHeaderAvatar');
  const idEl = document.getElementById('profileHeaderId');
  const drawerName = document.getElementById('drawerUserName');
  const drawerAvatar = document.getElementById('drawerUserAvatar');

  if (nameEl) nameEl.textContent = u.name;
  if (userTagEl) userTagEl.textContent = `@${u.username} • ${u.userType.toUpperCase()}`;
  if (avatarEl) avatarEl.innerHTML = renderPortraitImage(getProfilePortrait(u.avatar));
  if (idEl) idEl.textContent = u.registrationId || u.id;
  if (drawerName) drawerName.textContent = u.name;
  if (drawerAvatar) drawerAvatar.textContent = u.avatar;

  // Grid details
  const detailsGrid = document.getElementById('profileDetailsGrid');
  if (detailsGrid) {
    detailsGrid.innerHTML = `
      <div class="profile-field-box">
        <div class="profile-field-label">Full Name</div>
        <div class="profile-field-value">${escapeHTML(u.name)}</div>
      </div>
      <div class="profile-field-box">
        <div class="profile-field-label">Username</div>
        <div class="profile-field-value">@${escapeHTML(u.username)}</div>
      </div>
      <div class="profile-field-box">
        <div class="profile-field-label">Mobile Number</div>
        <div class="profile-field-value">${escapeHTML(u.phone)}</div>
      </div>
      <div class="profile-field-box">
        <div class="profile-field-label">Email Address</div>
        <div class="profile-field-value">${escapeHTML(u.email)}</div>
      </div>
      <div class="profile-field-box">
        <div class="profile-field-label">Date of Birth</div>
        <div class="profile-field-value">${escapeHTML(u.dob)}</div>
      </div>
      <div class="profile-field-box">
        <div class="profile-field-label">Gender</div>
        <div class="profile-field-value">${escapeHTML(u.gender)}</div>
      </div>
      <div class="profile-field-box" style="grid-column: 1 / -1;">
        <div class="profile-field-label">Registered Residential Address</div>
        <div class="profile-field-value">${escapeHTML(u.address)}, ${escapeHTML(u.city)}</div>
      </div>
      <div class="profile-field-box" style="grid-column: 1 / -1;">
        <div class="profile-field-label">Bio / About Me</div>
        <div class="profile-field-value">${escapeHTML(u.bio)}</div>
      </div>
    `;
  }

  // Saved Payment Methods
  const paymentsList = document.getElementById('profilePaymentMethodsList');
  if (paymentsList) {
    paymentsList.innerHTML = u.paymentMethods.length ? u.paymentMethods.map(pm => `
      <div class="problem-card-item" style="padding: 10px 14px; margin-bottom: 8px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          ${renderIconImage(pm.type === 'UPI' ? 'smartphone' : 'credit-card')}
          <div>
            <div style="font-weight: 700; font-size: 0.9rem;">${escapeHTML(pm.label)}</div>
            <div style="font-size: 0.78rem; color: var(--text-secondary);">${escapeHTML(pm.detail)}</div>
          </div>
        </div>
        <button class="btn-secondary" style="padding: 4px 8px; font-size: 0.75rem;" data-remove-payment="${escapeHTML(pm.id)}">Remove</button>
      </div>
    `).join('') : '<p class="payment-demo-notice" role="note">No payment methods are saved. VME does not store card or bank credentials.</p>';
    paymentsList.querySelectorAll('[data-remove-payment]').forEach(button => {
      button.addEventListener('click', () => window.removePaymentMethod(button.dataset.removePayment));
    });
  }
}

window.openEditProfileModal = function() {
  const modal = document.getElementById('editProfileModal');
  const u = state.currentUser;

  document.getElementById('editNameInput').value = u.name;
  document.getElementById('editUsernameInput').value = u.username;
  document.getElementById('editPhoneInput').value = u.phone;
  document.getElementById('editEmailInput').value = u.email;
  document.getElementById('editDobInput').value = u.dob;
  document.getElementById('editGenderInput').value = u.gender;
  document.getElementById('editAddressInput').value = u.address;
  document.getElementById('editCityInput').value = u.city;
  document.getElementById('editBioInput').value = u.bio;

  if (modal && !modal.open) modal.showModal();
  if (modal) modal.classList.add('active');
};

function closeEditProfileModal() {
  const modal = document.getElementById('editProfileModal');
  if (modal?.open) modal.close();
}
window.closeEditProfileModal = closeEditProfileModal;

window.saveProfileChanges = function() {
  state.currentUser.name = document.getElementById('editNameInput').value;
  state.currentUser.username = document.getElementById('editUsernameInput').value;
  state.currentUser.phone = document.getElementById('editPhoneInput').value;
  state.currentUser.email = document.getElementById('editEmailInput').value;
  state.currentUser.dob = document.getElementById('editDobInput').value;
  state.currentUser.gender = document.getElementById('editGenderInput').value;
  state.currentUser.address = document.getElementById('editAddressInput').value;
  state.currentUser.city = document.getElementById('editCityInput').value;
  state.currentUser.bio = document.getElementById('editBioInput').value;

  closeEditProfileModal();
  renderProfileView();
  showToast('Profile updated successfully!', 'success');
};

window.changeAvatar = function() {
  const avatars = ['👨‍💼', '👩‍💼', '👨‍🔧', '⚡👩‍🔧', '🏎️', '🏍️', '🚀', '🧑‍💻'];
  const currentIdx = avatars.indexOf(state.currentUser.avatar);
  const nextIdx = (currentIdx + 1) % avatars.length;
  state.currentUser.avatar = avatars[nextIdx];
  renderProfileView();
  showToast('Profile avatar updated!', 'info');
};

window.removePaymentMethod = function(id) {
  state.currentUser.paymentMethods = state.currentUser.paymentMethods.filter(p => p.id !== id);
  renderProfileView();
  showToast('Payment method removed.', 'info');
};

window.confirmDeleteAccount = function() {
  if (confirm('CRITICAL WARNING: Are you sure you want to permanently delete your VME Account? All vehicle history, invoices, and profile data will be permanently wiped.')) {
    const confirmation = prompt('Type "DELETE" in capital letters to confirm account closure:');
    if (confirmation === 'DELETE') {
      showToast('Your account and associated data have been permanently removed.', 'error');
      openAuthModal('login');
    } else {
      showToast('Account deletion aborted.', 'info');
    }
  }
};

// ==========================================================================
// SETTINGS, PRIVACY & PERMISSIONS CENTER
// ==========================================================================
function initSettingsView() {
  // Location privacy radio items
  const locationRadios = document.querySelectorAll('.location-privacy-radio');
  locationRadios.forEach(radio => {
    radio.addEventListener('click', () => {
      const val = radio.dataset.val;
      setLocationPrivacy(val);
    });
  });

  // Permissions Toggles
  const toggleContact = document.getElementById('toggleContactPerm');
  const toggleCamera = document.getElementById('toggleCameraPerm');
  const toggleDataShare = document.getElementById('toggleDataShare');
  const toggleBiometric = document.getElementById('toggleBiometric');
  const toggle2FA = document.getElementById('toggle2FA');
  const contactChannel = document.getElementById('securityContactChannel');
  if (contactChannel) {
    contactChannel.addEventListener('change', () => {
      const input = document.getElementById('securityContactValue');
      if (!input) return;
      input.type = contactChannel.value === 'email' ? 'email' : 'tel';
      input.placeholder = contactChannel.value === 'email' ? 'New email address' : '+91 98765 43210';
      input.autocomplete = contactChannel.value === 'email' ? 'email' : 'tel';
    });
  }

  if (toggleContact) {
    toggleContact.checked = state.permissions.contactPermission;
    toggleContact.addEventListener('change', (e) => {
      state.permissions.contactPermission = e.target.checked;
      showToast(`Contact permission ${e.target.checked ? 'granted' : 'revoked'}.`, 'info');
    });
  }

  if (toggleCamera) {
    toggleCamera.checked = state.permissions.cameraPermission;
    toggleCamera.addEventListener('change', (e) => {
      state.permissions.cameraPermission = e.target.checked;
      showToast(`Camera & Mic permission ${e.target.checked ? 'granted' : 'revoked'}.`, 'info');
    });
  }

  if (toggleDataShare) {
    toggleDataShare.checked = state.permissions.dataSharing;
    toggleDataShare.addEventListener('change', (e) => {
      state.permissions.dataSharing = e.target.checked;
      showToast(`Diagnostics data sharing ${e.target.checked ? 'enabled' : 'disabled'}.`, 'info');
    });
  }

  if (toggleBiometric) {
    toggleBiometric.checked = state.security.biometricLogin;
    toggleBiometric.addEventListener('change', (e) => {
      state.security.biometricLogin = e.target.checked;
      showToast(`Biometric fingerprint / Face ID login ${e.target.checked ? 'enabled' : 'disabled'}.`, 'info');
    });
  }

  if (toggle2FA) {
    toggle2FA.checked = state.security.twoFactorAuth;
    toggle2FA.addEventListener('change', (e) => {
      state.security.twoFactorAuth = e.target.checked;
      showToast(`Two-Factor Authentication (2FA) ${e.target.checked ? 'enabled' : 'disabled'}.`, 'info');
    });
  }
}

async function loadAccountSecurityStatus() {
  if (!state.isLoggedIn || !document.getElementById('securityEmailValue')) return;
  try {
    const result = await authApiRequest('/api/auth/security');
    const emailValue = document.getElementById('securityEmailValue');
    const phoneValue = document.getElementById('securityPhoneValue');
    const emailStatus = document.getElementById('securityEmailStatus');
    const phoneStatus = document.getElementById('securityPhoneStatus');
    if (emailValue) emailValue.textContent = result.user.email;
    if (phoneValue) phoneValue.textContent = `+${result.user.phone}`;
    if (emailStatus) {
      emailStatus.textContent = result.user.emailVerified ? 'Verified' : 'Not verified (optional)';
      emailStatus.classList.toggle('is-verified', result.user.emailVerified);
    }
    if (phoneStatus) {
      phoneStatus.textContent = result.user.phoneVerified ? 'Verified' : 'Not verified (optional)';
      phoneStatus.classList.toggle('is-verified', result.user.phoneVerified);
    }
    const otpArea = document.getElementById('securityContactOtpArea');
    const pending = document.getElementById('securityContactPending');
    if (otpArea) otpArea.hidden = !result.pendingContact;
    if (pending) {
      pending.textContent = result.pendingContact
        ? `Waiting to verify ${result.pendingContact.value} by ${result.pendingContact.channel}. Resend is available after 60 seconds.`
        : '';
    }
    const contactInput = document.getElementById('securityContactValue');
    if (contactInput && result.pendingContact) {
      const channelSelect = document.getElementById('securityContactChannel');
      if (channelSelect) {
        channelSelect.value = result.pendingContact.channel;
        channelSelect.dispatchEvent(new Event('change'));
      }
      contactInput.value = result.pendingContact.channel === 'phone'
        ? `+${result.pendingContact.value}`
        : result.pendingContact.value;
    }
  } catch (error) {
    console.warn('Account security details could not be loaded:', error.message);
    showToast(error.message, 'error');
  }
}

window.requestContactChange = async function() {
  const channel = document.getElementById('securityContactChannel')?.value || 'email';
  const value = document.getElementById('securityContactValue')?.value.trim() || '';
  if (!value) {
    showToast(`Enter the new ${channel === 'email' ? 'email address' : 'mobile number'}.`, 'error');
    return;
  }
  try {
    const result = await authApiRequest('/api/auth/contact/change', { channel, value });
    document.getElementById('securityContactOtpArea').hidden = false;
    document.getElementById('securityContactPending').textContent =
      `Code sent to ${channel === 'email' ? 'the new email address' : 'the new mobile number'}. It expires in 5 minutes.`;
    showToast(result.message, 'success');
    await loadAccountSecurityStatus();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.verifyContactChange = async function() {
  const channel = document.getElementById('securityContactChannel')?.value || 'email';
  const code = document.getElementById('securityContactOtpInput')?.value.trim() || '';
  if (!/^\d{6}$/.test(code)) {
    showToast('Enter the complete 6-digit code.', 'error');
    return;
  }
  try {
    const result = await authApiRequest('/api/auth/contact/verify', { channel, code });
    document.getElementById('securityContactOtpInput').value = '';
    document.getElementById('securityContactOtpArea').hidden = true;
    showToast(result.message, 'success');
    await loadAccountSecurityStatus();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.cancelContactChange = async function() {
  try {
    const result = await authApiRequest('/api/auth/contact/cancel', {});
    document.getElementById('securityContactOtpInput').value = '';
    document.getElementById('securityContactOtpArea').hidden = true;
    showToast(result.message, 'info');
    await loadAccountSecurityStatus();
  } catch (error) {
    showToast(error.message, 'error');
  }
};

function setLocationPrivacy(val) {
  state.permissions.locationPrivacy = val;
  document.querySelectorAll('.location-privacy-radio').forEach(r => {
    if (r.dataset.val === val) r.classList.add('selected');
    else r.classList.remove('selected');
  });

  let msg = 'Location allowed while using VME app';
  if (val === 'always') msg = 'Always allow location (Background tracking active)';
  if (val === 'never') msg = 'Location blocked (Manual address required)';
  showToast(msg, 'info');
}

window.testCameraAndMic = function() {
  if (navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: false, audio: true })
      .then(() => {
        showToast('Microphone & Speaker test PASSED! Audio working flawlessly.', 'success');
      })
      .catch(() => {
        showToast('Microphone & Speaker test simulated: Audio ready for In-App Calls.', 'info');
      });
  } else {
    showToast('In-App VoIP Audio & Speaker certified ready.', 'info');
  }
};

window.openChangePasswordModal = function() {
  if (!state.isLoggedIn) {
    openAuthModal('login');
    return;
  }
  const modal = document.getElementById('changePasswordModal');
  const form = document.getElementById('changePasswordForm');
  form?.reset();
  if (modal && !modal.open) modal.showModal();
  modal?.classList.add('active');
};

window.closeChangePasswordModal = function() {
  const modal = document.getElementById('changePasswordModal');
  if (modal?.open) modal.close();
};

window.handleChangePassword = async function(event) {
  event.preventDefault();
  const currentPassword = document.getElementById('currentPasswordInput').value;
  const newPassword = document.getElementById('newPasswordInput').value;
  const confirmPassword = document.getElementById('confirmNewPasswordInput').value;
  if (newPassword !== confirmPassword) {
    showToast('New passwords do not match.', 'error');
    return;
  }

  const button = document.querySelector('#changePasswordForm button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/password/change', { currentPassword, newPassword });
    closeChangePasswordModal();
    showToast(result.message, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    if (button) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
};

window.toggleConnectedAccount = function(platform) {
  state.connectedAccounts[platform] = !state.connectedAccounts[platform];
  const isConn = state.connectedAccounts[platform];
  showToast(`${platform.toUpperCase()} account ${isConn ? 'connected' : 'disconnected'}.`, 'info');

  const btn = document.getElementById(`btnConnect_${platform}`);
  if (btn) {
    btn.textContent = isConn ? 'Disconnect' : 'Connect';
    btn.classList.toggle('btn-primary', !isConn);
    btn.classList.toggle('btn-secondary', isConn);
  }
};

// ==========================================================================
// MECHANIC & ELECTRICIAN WORKSPACE DASHBOARDS
// ==========================================================================
function renderMechanicDashboard() {
  const container = document.getElementById('mechanicDashboardContent');
  if (container) void renderTechnicianDashboard(container, 'mechanic');
}

function renderElectricianDashboard() {
  const container = document.getElementById('electricianDashboardContent');
  if (container) void renderTechnicianDashboard(container, 'electrician');
}

async function renderTechnicianDashboard(container, role) {
  const isMechanic = role === 'mechanic';
  const accent = isMechanic ? 'var(--amber)' : 'var(--electric)';
  const icon = isMechanic ? 'wrench' : 'zap';
  const title = isMechanic ? 'Mechanic Service Requests' : 'Electrician Service Requests';
  container.innerHTML = `
    <div class="hero-banner" style="border-color: ${accent};">
      <div class="hero-tag">${renderIconImage(icon)} ${isMechanic ? 'MECHANIC' : 'ELECTRICIAN'} CONSOLE</div>
      <h2 class="hero-title" style="font-size: 1.8rem;">${title}</h2>
      <p class="hero-desc">Bookings assigned to your verified account are listed below.</p>
    </div>
    <div id="assignedBookingsList" aria-live="polite">
      <p class="nearby-technicians-message">Loading assigned bookings…</p>
    </div>
  `;

  const list = container.querySelector('#assignedBookingsList');
  if (!list) return;
  try {
    const { bookings } = await authApiRequest('/api/technician/bookings');
    if (!bookings.length) {
      list.innerHTML = '<div class="settings-card">No service bookings have been assigned to your account yet.</div>';
      return;
    }
    list.innerHTML = bookings.map(booking => `
      <article class="booking-wizard-card" style="margin: 1rem 0;">
        <div style="display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;">
          <strong>${escapeHTML(booking.service.problemName)}</strong>
          <span>${escapeHTML(booking.status)} · ${new Date(booking.createdAt).toLocaleString()}</span>
        </div>
        <p><strong>Vehicle:</strong> ${escapeHTML(booking.vehicle.brand)} ${escapeHTML(booking.vehicle.model)} (${escapeHTML(booking.vehicle.type)})${booking.vehicle.registrationNumber ? ` · ${escapeHTML(booking.vehicle.registrationNumber)}` : ''}</p>
        <p><strong>Customer:</strong> ${escapeHTML(booking.customer.name)} · ${escapeHTML(booking.customer.phone)}</p>
        <p><strong>Service:</strong> ${escapeHTML(booking.service.category)}${booking.service.issueType ? ` · ${escapeHTML(booking.service.issueType)}` : ''}</p>
        <p><strong>Issue details:</strong> ${escapeHTML(booking.service.description || 'No additional notes')}</p>
        <p><strong>Location:</strong> ${escapeHTML(booking.location.address)} · ${booking.location.latitude.toFixed(5)}, ${booking.location.longitude.toFixed(5)}</p>
        <p><strong>Labor quote:</strong> ₹${booking.laborCharge} · ${escapeHTML(booking.laborPeriod)}</p>
        <p><strong>Payment:</strong> Not processed (demo)</p>
        <div><strong>Complaint photos:</strong> ${booking.complaintPhotos.map(photo => escapeHTML(photo.name)).join(', ')}</div>
      </article>
    `).join('');
  } catch (error) {
    list.innerHTML = `<p class="nearby-technicians-message" role="alert">${escapeHTML(error.message)}</p>`;
  }
}

// ==========================================================================
// AUTH MODALS (Customer, Mechanic, Electrician Registration & Login)
// ==========================================================================
function initAuthModals() {
  const authModal = document.getElementById('authModal');
  const authCloseBtn = document.getElementById('authCloseBtn');

  authModal?.addEventListener('click', () => { authModalInteracted = true; });
  authModal?.addEventListener('keydown', () => { authModalInteracted = true; });
  authModal?.addEventListener('input', () => { authModalInteracted = true; });
  authModal?.addEventListener('close', () => authModal.classList.remove('active'));
  document.getElementById('changePasswordModal')?.addEventListener('close', event => {
    event.currentTarget.classList.remove('active');
  });
  authModal?.addEventListener('cancel', event => {
    if (!state.isLoggedIn) event.preventDefault();
  });

  if (authCloseBtn) {
    authCloseBtn.addEventListener('click', () => {
      closeAuthModal();
      navigateTo('home');
    });
  }

  // Password Eye Symbol Show/Hide Toggles
  const eyeButtons = document.querySelectorAll('.eye-toggle-btn');
  eyeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetInputId = btn.dataset.target;
      const targetInput = document.getElementById(targetInputId);
      if (targetInput) {
        if (targetInput.type === 'password') {
          targetInput.type = 'text';
          btn.innerHTML = renderIconImage('eye');
        } else {
          targetInput.type = 'password';
          btn.innerHTML = renderIconImage('eye-off');
        }
      }
    });
  });

  // Switch between Login and Register tabs
  const tabLogin = document.getElementById('authTabLogin');
  const tabRegister = document.getElementById('authTabRegister');

  if (tabLogin && tabRegister) {
    tabLogin.addEventListener('click', () => switchAuthTab('login'));
    tabRegister.addEventListener('click', () => switchAuthTab('register'));
  }

  // Register Role Dropdown / Switcher
  const loginRoleSelect = document.getElementById('loginRoleSelect');
  if (loginRoleSelect) {
    loginRoleSelect.addEventListener('change', (e) => {
      updateLoginRoleFields(e.target.value);
    });
  }

  const regRoleSelect = document.getElementById('regRoleSelect');
  if (regRoleSelect) {
    regRoleSelect.addEventListener('change', (e) => {
      updateRegisterFormFields(e.target.value);
    });
  }

  initOtpInputs();
}

function openAuthModal(tab = 'login') {
  const modal = document.getElementById('authModal');
  if (modal) {
    if (!modal.open) modal.showModal();
    modal.classList.add('active');
    switchAuthTab(tab);
  }
}
window.openAuthModal = openAuthModal;

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal?.open) modal.close();
}

function updateAuthTabControls(tab) {
  const tabLogin = document.getElementById('authTabLogin');
  const tabRegister = document.getElementById('authTabRegister');
  const loginForm = document.getElementById('loginFormContainer');
  const registerForm = document.getElementById('registerFormContainer');
  const resetForm = document.getElementById('passwordResetContainer');
  const verificationContainer = document.getElementById('verificationContainer');
  const successContainer = document.getElementById('registrationSuccessContainer');
  const tabSwitcher = document.querySelector('.auth-tab-switch');
  const isLogin = tab === 'login';
  const isRegister = tab === 'register';
  const isVerification = tab === 'verification';
  const isSuccess = tab === 'success';

  tabLogin?.classList.toggle('active', isLogin);
  tabRegister?.classList.toggle('active', isRegister);
  if (loginForm) loginForm.style.display = isLogin ? 'block' : 'none';
  if (registerForm) registerForm.style.display = isRegister ? 'block' : 'none';
  if (resetForm) resetForm.style.display = tab === 'reset' ? 'block' : 'none';
  if (verificationContainer) verificationContainer.style.display = isVerification ? 'block' : 'none';
  if (successContainer) successContainer.style.display = isSuccess ? 'block' : 'none';
  if (tabSwitcher) tabSwitcher.style.display = (tab === 'reset' || isSuccess || isVerification) ? 'none' : 'flex';
}

function populatePasswordResetEmail() {
  const loginEmail = document.getElementById('loginEmailPhoneInput')?.value.trim() || '';
  const resetEmail = document.getElementById('resetEmailInput');
  if (resetEmail && loginEmail) resetEmail.value = loginEmail;
}


function updateLoginRoleFields(role) {
  const label = document.getElementById('loginIdentifierLabel');
  const input = document.getElementById('loginEmailPhoneInput');
  const hint = document.getElementById('loginIdentifierHint');
  if (!label || !input) return;

  if (role === 'mechanic') {
    label.textContent = 'Mechanic Registration ID:';
    input.placeholder = 'e.g. VME-MECH-9021';
    if (hint) {
      hint.textContent = 'Submit your assigned Mechanic Registration ID (or email/phone) and password.';
      hint.style.display = 'block';
    }
  } else if (role === 'electrician') {
    label.textContent = 'Electrician Registration ID:';
    input.placeholder = 'e.g. VME-ELEC-7712';
    if (hint) {
      hint.textContent = 'Submit your assigned Electrician Registration ID (or email/phone) and password.';
      hint.style.display = 'block';
    }
  } else {
    label.textContent = 'Email or Mobile Number:';
    input.placeholder = 'name@domain.com or 9876543210';
    if (hint) hint.style.display = 'none';
  }
}

function switchAuthTab(tab) {
  updateAuthTabControls(tab);
  if (tab === 'login') {
    updateLoginRoleFields(document.getElementById('loginRoleSelect')?.value || 'customer');
  }
  if (tab === 'register') {
    updateRegisterFormFields(document.getElementById('regRoleSelect')?.value || 'customer');
  }
  if (tab === 'reset') populatePasswordResetEmail();
}

function updateRegisterFormFields(role) {
  const mechanicFields = document.getElementById('mechanicExtraFields');
  const electricianFields = document.getElementById('electricianExtraFields');
  const technicianLocationFields = document.getElementById('technicianLocationFields');
  if (mechanicFields) mechanicFields.style.display = role === 'mechanic' ? 'block' : 'none';
  if (electricianFields) electricianFields.style.display = role === 'electrician' ? 'block' : 'none';
  if (technicianLocationFields) technicianLocationFields.style.display = role === 'customer' ? 'none' : 'block';
  for (const technicianRole of ['mechanic', 'electrician']) {
    const requiredIds = [
      `${technicianRole}WorkshopName`,
      `${technicianRole}Experience`,
      `${technicianRole}City`,
      `${technicianRole}ServiceArea`,
      `${technicianRole}Specializations`
    ];
    requiredIds.forEach(id => {
      const input = document.getElementById(id);
      if (input) input.required = role === technicianRole;
    });
  }
}

window.captureTechnicianLocation = function() {
  const status = document.getElementById('technicianLocationStatus');
  if (!navigator.geolocation) {
    showToast('Location sharing is not available in this browser.', 'error');
    return;
  }

  if (status) status.textContent = 'Waiting for location permission…';
  navigator.geolocation.getCurrentPosition(position => {
    document.getElementById('regLatitude').value = position.coords.latitude;
    document.getElementById('regLongitude').value = position.coords.longitude;
    if (status) status.textContent = 'Workshop location saved. Customers will only see your distance.';
  }, () => {
    if (status) status.textContent = 'Location could not be read. Allow browser location access and try again.';
    showToast('Allow location access to register as a nearby technician.', 'error');
  }, { enableHighAccuracy: true, timeout: 10000 });
};

async function authApiRequest(endpoint, body) {
  let response;
  try {
    response = await fetch(endpoint, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: body === undefined ? { Accept: 'application/json' } : {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('Unable to connect to the authentication server. Check that the backend is running and try again.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The authentication server returned an invalid response.');
  }
  if (!response.ok) {
    const error = new Error(result.error || 'The authentication request failed.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function applyAuthenticatedUser(user) {
  state.currentUser = {
    ...state.currentUser,
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    userType: user.role,
    registrationId: user.registrationId || user.id
  };
  state.isLoggedIn = true;
  setRole(user.role);
  const topNavAvatar = document.getElementById('topNavAvatar');
  const topNavName = document.querySelector('.user-name-sm');
  const drawerRole = document.getElementById('drawerUserRole');
  const connectedGoogleEmail = document.getElementById('connectedGoogleEmail');
  if (topNavAvatar) topNavAvatar.textContent = state.currentUser.avatar;
  if (topNavName) topNavName.textContent = user.name;
  if (drawerRole) {
    drawerRole.textContent = user.registrationId
      ? `${user.role} • ${user.registrationId}`
      : `${user.role} account`;
  }
  if (connectedGoogleEmail) connectedGoogleEmail.textContent = user.email;
  renderProfileView();
  void loadAccountSecurityStatus();
  if (state.activeView === 'service' && state.bookingStep === 5 && user.role === 'customer') {
    state.nearbyTechniciansKey = '';
    void loadNearbyTechnicians();
  }
}

async function initializeAuthentication() {
  openAuthModal('login');

  try {
    const { user } = await authApiRequest('/api/auth/session');
    if (user) {
      applyAuthenticatedUser(user);
      if (!authModalInteracted) closeAuthModal();
      return;
    }

    state.isLoggedIn = false;
  } catch (error) {
    if (error.status !== 401) showToast(error.message, 'error');
    console.warn('Initial session check skipped:', error.message);
  }
}

async function logout() {
  try {
    await authApiRequest('/api/auth/logout', {});
  } catch (error) {
    showToast(error.message, 'error');
    return;
  }

  state.isLoggedIn = false;
  state.currentUser = {
    ...state.currentUser,
    id: '',
    name: 'Guest',
    username: '',
    email: '',
    phone: '',
    userType: 'customer'
  };
  setRole('customer');
  renderProfileView();
  const topNavName = document.querySelector('.user-name-sm');
  const drawerRole = document.getElementById('drawerUserRole');
  const connectedGoogleEmail = document.getElementById('connectedGoogleEmail');
  if (topNavName) topNavName.textContent = 'Guest';
  if (drawerRole) drawerRole.textContent = 'Not signed in';
  if (connectedGoogleEmail) connectedGoogleEmail.textContent = 'Not connected';
  openAuthModal('login');
  showToast('You have been signed out.', 'success');
}
window.logout = logout;

function initOtpInputs() {
  document.querySelectorAll('.otp-input-row').forEach(row => {
    const digits = [...row.querySelectorAll('.otp-digit')];
    digits.forEach((input, index) => {
      input.addEventListener('input', () => {
        const entered = input.value.replace(/\D/g, '');
        if (entered.length > 1) {
          const characters = entered.slice(0, digits.length - index);
          [...characters].forEach((character, characterIndex) => {
            digits[index + characterIndex].value = character;
          });
          if (characters.length) {
            digits[Math.min(index + characters.length, digits.length) - 1].focus();
          }
          return;
        }
        input.value = entered;
        if (input.value && digits[index + 1]) digits[index + 1].focus();
      });
      input.addEventListener('keydown', event => {
        if (event.key === 'Backspace' && !input.value && digits[index - 1]) digits[index - 1].focus();
        if (event.key === 'ArrowLeft' && digits[index - 1]) digits[index - 1].focus();
        if (event.key === 'ArrowRight' && digits[index + 1]) digits[index + 1].focus();
      });
      input.addEventListener('paste', event => {
        const pasted = (event.clipboardData?.getData('text') || '')
          .replace(/\D/g, '')
          .slice(0, digits.length);
        if (!pasted) return;
        event.preventDefault();
        digits.forEach((digit, digitIndex) => { digit.value = pasted[digitIndex] || ''; });
        digits[Math.min(pasted.length, digits.length) - 1].focus();
      });
    });
  });
}

function getOtpCode(channel) {
  return [...document.querySelectorAll(`[data-otp-channel="${channel}"] .otp-digit`)]
    .map(input => input.value)
    .join('');
}

function clearOtpCode(channel) {
  const inputs = [...document.querySelectorAll(`[data-otp-channel="${channel}"] .otp-digit`)];
  inputs.forEach(input => { input.value = ''; });
  inputs[0]?.focus();
}

function renderVerificationStatus(data) {
  activeVerificationState = data;
  const user = data.user;
  const name = document.getElementById('verificationUserName');
  const email = document.getElementById('verificationEmailAddress');
  const phone = document.getElementById('verificationPhoneNumber');
  if (name) name.textContent = `Welcome, ${user.name}`;
  if (email) email.textContent = user.email;
  if (phone) phone.textContent = `+${user.phone}`;

  for (const channel of ['email', 'phone']) {
    const status = data.verification[channel];
    const statusElement = document.getElementById(`${channel}VerificationStatus`);
    const sendButton = document.getElementById(`send${channel === 'email' ? 'Email' : 'Phone'}VerificationButton`);
    const challenge = document.getElementById(`${channel}OtpChallenge`);
    const countdown = document.getElementById(`${channel}VerificationCountdown`);
    const valueInput = document.getElementById(channel === 'email' ? 'correctEmailInput' : 'correctPhoneInput');
    const correctionRow = document.getElementById(`${channel}CorrectionRow`);
    if (statusElement) {
      statusElement.textContent = status.verified ? 'Verified' : 'Not verified';
      statusElement.classList.toggle('is-verified', status.verified);
    }
    if (sendButton) {
      sendButton.disabled = status.verified || status.resendAvailableInSeconds > 0;
      sendButton.textContent = status.verified
        ? 'Verified'
        : status.resendAvailableInSeconds > 0 ? 'Resend code' : status.expiresInSeconds > 0 ? 'Resend code' : `Verify ${channel === 'email' ? 'Email' : 'Mobile'}`;
    }
    if (challenge) challenge.hidden = status.verified || (status.expiresInSeconds <= 0 && status.resendAvailableInSeconds <= 0);
    if (correctionRow) correctionRow.hidden = status.verified;
    if (countdown) {
      countdown.textContent = status.resendAvailableInSeconds > 0
        ? `Resend available in ${status.resendAvailableInSeconds}s`
        : status.expiresInSeconds > 0 ? `Code expires in ${status.expiresInSeconds}s` : '';
    }
    if (valueInput) valueInput.value = channel === 'email' ? user.email : `+${user.phone}`;
  }

  const continueButton = document.getElementById('verificationContinueButton');
  if (continueButton) {
    continueButton.disabled = !(data.verification.email.verified && data.verification.phone.verified);
  }
}

function showVerificationScreen(data) {
  renderVerificationStatus(data);
  openAuthModal('verification');
  if (verificationCountdownTimer) clearInterval(verificationCountdownTimer);
  verificationCountdownTimer = setInterval(() => {
    if (!activeVerificationState) return;
    for (const channel of ['email', 'phone']) {
      const status = activeVerificationState.verification[channel];
      if (status.resendAvailableInSeconds > 0) status.resendAvailableInSeconds -= 1;
      if (status.expiresInSeconds > 0) status.expiresInSeconds -= 1;
    }
    renderVerificationStatus(activeVerificationState);
  }, 1000);
}

async function refreshVerificationStatus() {
  const result = await authApiRequest('/api/auth/verification/status');
  renderVerificationStatus(result);
  return result;
}

window.sendAccountVerificationCode = async function(channel) {
  const button = document.getElementById(`send${channel === 'email' ? 'Email' : 'Phone'}VerificationButton`);
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/verification/send', { channel });
    showToast(result.message, 'success');
    await refreshVerificationStatus();
    const firstDigit = document.querySelector(`[data-otp-channel="${channel}"] .otp-digit`);
    firstDigit?.focus();
  } catch (error) {
    showToast(error.message, 'error');
    try {
      await refreshVerificationStatus();
    } catch (statusError) {
      console.warn('Verification status refresh failed:', statusError.message);
    }
  } finally {
    if (button) {
      button.removeAttribute('aria-busy');
      if (!activeVerificationState?.verification[channel]?.verified) {
        button.disabled = activeVerificationState?.verification[channel]?.resendAvailableInSeconds > 0;
      }
    }
  }
};

window.verifyAccountContact = async function(channel) {
  const code = getOtpCode(channel);
  if (!/^\d{6}$/.test(code)) {
    showToast('Enter all six digits of the verification code.', 'error');
    return;
  }
  const button = document.querySelector(`#${channel}OtpChallenge button`);
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/verification/verify', { channel, code });
    renderVerificationStatus(result);
    clearOtpCode(channel);
    showToast(`${channel === 'email' ? 'Email' : 'Mobile number'} verified.`, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    if (button) {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    }
  }
};

window.correctPendingContact = async function(channel) {
  const value = document.getElementById(channel === 'email' ? 'correctEmailInput' : 'correctPhoneInput')?.value.trim();
  if (!value) {
    showToast(`Enter the correct ${channel === 'email' ? 'email address' : 'mobile number'}.`, 'error');
    return;
  }
  try {
    const result = await authApiRequest('/api/auth/verification/contact', { channel, value });
    renderVerificationStatus(result);
    clearOtpCode(channel);
    showToast(`${channel === 'email' ? 'Email address' : 'Mobile number'} updated. Request a new code.`, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
};

window.completeRegistrationVerification = async function() {
  const button = document.getElementById('verificationContinueButton');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/verification/complete', {});
    applyAuthenticatedUser(result.user);
    closeAuthModal();
    if (verificationCountdownTimer) clearInterval(verificationCountdownTimer);
    activeVerificationState = null;
    showToast(`Welcome to VME, ${result.user.name}.`, 'success');
  } catch (error) {
    showToast(error.message, 'error');
    try {
      await refreshVerificationStatus();
    } catch (statusError) {
      console.warn('Verification status refresh failed:', statusError.message);
    }
  } finally {
    if (button) {
      button.removeAttribute('aria-busy');
      button.disabled = !(activeVerificationState?.verification.email.verified &&
        activeVerificationState?.verification.phone.verified);
    }
  }
};

window.handleLoginSubmit = async function(e) {
  if (e) e.preventDefault();
  const emailOrPhone = document.getElementById('loginEmailPhoneInput')?.value;
  const password = document.getElementById('loginPasswordInput')?.value;
  const role = document.getElementById('loginRoleSelect')?.value || 'customer';
  const rememberMe = document.getElementById('loginRememberMe')?.checked === true;

  if (!emailOrPhone || !password) {
    showToast('Please enter your email/mobile and password.', 'error');
    return;
  }

  const button = document.querySelector('#loginFormContainer button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/login', { emailOrPhone, password, role, rememberMe });
    applyAuthenticatedUser(result.user);
    closeAuthModal();
    showToast(`Login completed successfully! Welcome back, ${result.user.name}.`, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    if (button) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
};


let pendingTechnicianAuth = null;

function showRegistrationSuccessModal(user) {
  pendingTechnicianAuth = {
    registrationId: user.registrationId,
    role: user.role,
    name: user.name
  };

  const roleName = user.role === 'mechanic' ? 'Mechanic' : 'Electrician';
  const titleEl = document.getElementById('regSuccessTitle');
  const msgEl = document.getElementById('regSuccessMessage');
  const badgeLabelEl = document.getElementById('regSuccessBadgeLabel');
  const idDisplayEl = document.getElementById('assignedRegistrationIdDisplay');

  if (titleEl) titleEl.textContent = `${roleName} Registration Completed!`;
  if (msgEl) msgEl.textContent = `Welcome ${user.name}! Your account has been verified. Below is your official ${roleName} Registration ID:`;
  if (badgeLabelEl) badgeLabelEl.textContent = `Official ${roleName} ID`;
  if (idDisplayEl) idDisplayEl.textContent = user.registrationId;

  switchAuthTab('success');
  showToast(`Registration complete! Your ID is ${user.registrationId}. Please submit your ID to log in.`, 'success');
}

window.proceedToLoginWithRegistrationId = function() {
  const regId = pendingTechnicianAuth?.registrationId || '';
  const role = pendingTechnicianAuth?.role || 'mechanic';

  switchAuthTab('login');

  const roleSelect = document.getElementById('loginRoleSelect');
  if (roleSelect) {
    roleSelect.value = role;
    updateLoginRoleFields(role);
  }

  const idInput = document.getElementById('loginEmailPhoneInput');
  if (idInput && regId) {
    idInput.value = regId;
  }

  const passInput = document.getElementById('loginPasswordInput');
  if (passInput) {
    passInput.value = '';
    passInput.focus();
  }

  showToast(`Please enter your password and click 'Log In to VME' to submit your Registration ID (${regId}).`, 'info');
};

window.copyRegistrationId = function() {
  const id = document.getElementById('assignedRegistrationIdDisplay')?.textContent?.trim();
  if (id && navigator.clipboard) {
    navigator.clipboard.writeText(id).then(() => {
      showToast(`Copied ${id} to clipboard!`, 'success');
    }).catch(() => {
      showToast(`Registration ID: ${id}`, 'info');
    });
  }
};

window.handleRegisterSubmit = async function(e) {
  if (e) e.preventDefault();
  const confirmPass = document.getElementById('regConfirmPasswordInput')?.value;
  const password = document.getElementById('regPasswordInput')?.value;
  if (password !== confirmPass) {
    showToast('Passwords do not match.', 'error');
    return;
  }

  const button = document.querySelector('#registerFormContainer button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const role = document.getElementById('regRoleSelect').value;
    const latitude = document.getElementById('regLatitude').value;
    const longitude = document.getElementById('regLongitude').value;
    const rolePrefix = role === 'mechanic' ? 'mechanic' : role === 'electrician' ? 'electrician' : null;
    if (role !== 'customer' && (!latitude || !longitude)) {
      showToast('Share your workshop location before registering as a technician.', 'error');
      return;
    }
    const result = await authApiRequest('/api/auth/register', {
      name: document.getElementById('regFullNameInput').value,
      username: document.getElementById('regUsernameInput').value,
      email: document.getElementById('regEmailInput').value,
      phone: document.getElementById('regPhoneInput').value,
      password,
      role,
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
      ...(rolePrefix ? {
        workshopName: document.getElementById(`${rolePrefix}WorkshopName`).value,
        experienceYears: document.getElementById(`${rolePrefix}Experience`).value,
        city: document.getElementById(`${rolePrefix}City`).value,
        serviceAreaLimit: document.getElementById(`${rolePrefix}ServiceArea`).value,
        specializations: document.getElementById(`${rolePrefix}Specializations`).value
      } : {})
    });
    applyAuthenticatedUser(result.user);
    closeAuthModal();
    const roleLabel = role === 'mechanic' ? 'Mechanic' : role === 'electrician' ? 'Electrician' : 'Customer';
    showToast(`${roleLabel} account created successfully! Welcome to VME, ${result.user.name}.`, 'success');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    if (button) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
};

window.requestPasswordReset = async function() {
  const emailInput = document.getElementById('resetEmailInput');
  if (!emailInput.reportValidity()) return;

  const button = document.querySelector('#passwordResetContainer > button');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/password-reset/request', { emailOrPhone: emailInput.value });
    showToast(result.message, 'success');
    document.getElementById('resetCodeInput').focus();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
      }
  }
};

window.completePasswordReset = async function(e) {
  if (e) e.preventDefault();
  const button = document.querySelector('#passwordResetContainer form button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  }
  try {
    const result = await authApiRequest('/api/auth/password-reset/complete', {
      emailOrPhone: document.getElementById('resetEmailInput').value,
      code: document.getElementById('resetCodeInput').value,
      password: document.getElementById('resetPasswordInput').value
    });
    showToast(result.message, 'success');
    switchAuthTab('login');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    if (button) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
};

// Static Modals for FAQs, Terms, Privacy Policy
window.openStaticModal = function(type) {
  if (type === 'terms') {
    alert("VME TERMS OF SERVICE & RULES:\n1. Direct In-App Contact: All calls and chat communications are encrypted and managed natively in the VME app.\n2. Genuine Parts: All components swapped carry standard manufacturer warranty.\n3. Transparent Pricing: Standard diagnostic rates apply with no hidden charges.\n4. Emergency Priority: High-speed roadside SOS dispatches are expedited within 15-30 minutes.");
  } else if (type === 'privacy') {
    alert("VME PRIVACY POLICY:\n1. Location Privacy: Exact GPS coordinates are shared exclusively with your assigned technician to navigate to your breakdown site.\n2. In-App Data: Phone numbers are masked through native VoIP calling.\n3. Payment Data: VME does not process payments or collect card or bank credentials. Future payments must use a provider-hosted checkout.");
  }
};
