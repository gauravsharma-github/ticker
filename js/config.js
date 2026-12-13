// App-wide constants. Change the name/branding here.
export const APP = {
  name: 'TickOff',
  tagline: 'Habit Tracker & Journal',
  version: '1.3.0 (web UI)',
  // Fill these in once you have them; Settings > About links open them.
  links: { privacy: '', terms: '' },
};

// Optional features. Photos and voice notes in journal notes are off: the Google Sheets
// backend stores text only (a sheet cell holds at most 50,000 characters).
export const FEATURES = {
  media: false,
};

// Subscription plans shown on the Ultimate screen. Billing is handled by the backend later.
export const PLANS = [
  { id: 'yearly', title: '1 Year', price: '$3.99', sub: 'Billed yearly', badge: 'Best value' },
  { id: 'monthly', title: '1 Month', price: '$0.99', sub: 'Billed monthly' },
  { id: 'lifetime', title: 'Lifetime', price: '$6.99', sub: 'Pay once, keep forever' },
];

// Habit colors (first three are the exact colors from the app screenshots).
export const PALETTE = [
  '#FFDB0D', '#FA4D56', '#00A878', '#F2A03D', '#4AB3D4', '#F07434',
  '#E0646F', '#B45CF0', '#3FB59B', '#4A8CC2', '#6CB86A', '#F06292',
  '#8D7CF0', '#C0CA33', '#FF8A65', '#90A4AE', '#26C6DA', '#FFB300',
];

// App theme (accent) colors selectable in Settings.
export const ACCENTS = ['#FFDB0D', '#00A878', '#4AB3D4', '#B45CF0', '#FA4D56', '#F2A03D', '#F06292', '#8D7CF0', '#6CB86A', '#FFFFFF'];

export const LANGUAGES = [
  ['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['hi', 'हिन्दी'], ['id', 'Bahasa Indonesia'],
  ['it', 'Italiano'], ['ja', '日本語'], ['ko', '한국어'], ['pl', 'Polski'], ['pt', 'Português'], ['ro', 'Română'],
  ['ru', 'Русский'], ['zh', '简体中文'], ['es', 'Español'], ['tr', 'Türkçe'], ['uk', 'Українська'],
];

export const HOME_VIEWS = [
  { id: 'streak', label: 'Streak view', icon: 'view_agenda', sub: 'Cards with a streak grid for every habit' },
  { id: 'list', label: 'List view', icon: 'view_list', sub: 'Compact grid of habits and days' },
  { id: 'agenda', label: 'Agenda view', icon: 'checklist', sub: "What's due today, with filters" },
];

export const HABIT_TYPES = [
  { id: 'yesno', label: 'Yes / No', icon: 'check_circle', sub: 'Mark it done each day' },
  { id: 'count', label: 'Count', icon: 'add_circle', sub: 'Tap to count up to a goal' },
  { id: 'measure', label: 'Measure', icon: 'straighten', sub: 'Log an amount, like steps' },
  { id: 'quit', label: 'Quit', icon: 'block', sub: 'Track days without it' },
];
