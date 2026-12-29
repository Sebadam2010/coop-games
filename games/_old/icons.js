const s = (b) => `<svg viewBox="0 0 64 64" fill="none" stroke="#2a1008" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
export const ICON = {
  wax: s('<path d="M4 44h20M2 34h16M8 54h20" stroke="#ffd98a"/><rect x="26" y="10" width="28" height="40" rx="4" fill="#fffaf0" transform="rotate(18 40 30)"/><path d="M40 21c-6 7-9 9-9 13a5 5 0 0 0 8 4l-2 7h7l-2-7a5 5 0 0 0 7-3c1-5-4-8-9-14z" fill="#d8213b" transform="rotate(18 40 32)"/>'),
  sock: s('<path d="M22 6h20v26l14 12a8 8 0 0 1-6 14H32a12 12 0 0 1-10-12z" fill="#2f9bff"/><path d="M22 6h20v9H22zM22 24h20" fill="#fff"/><path d="M10 40l-6 3M12 50l-7 5M10 30l-6-3" stroke="#ffd98a"/>'),
  sleeve: s('<path d="M6 60V34L28 12l24 20v28z" fill="#5a4a48"/><rect x="24" y="4" width="16" height="24" rx="3" fill="#fffaf0" transform="rotate(-14 32 16)"/><rect x="32" y="6" width="16" height="24" rx="3" fill="#ffd98a" transform="rotate(14 40 18)"/><path d="M18 34h34v10H18z" fill="#fff"/><circle cx="25" cy="39" r="2.5" fill="#c8933a"/>'),
  stray: s('<rect x="10" y="12" width="30" height="42" rx="4" fill="#7a1230"/><rect x="16" y="8" width="30" height="42" rx="4" fill="#fffaf0"/><ellipse cx="31" cy="29" rx="9" ry="11" fill="#1a0b10"/><path d="M50 44l8 8M50 56l6 2" stroke="#ffd98a"/>'),
  brandy: s('<path d="M14 8h36c4 20-4 32-14 34v10h10v6H18v-6h10V42C18 40 10 28 14 8z" fill="#ffffff44" stroke="#fff"/><path d="M15 24h34c-2 9-8 14-17 14s-15-5-17-14z" fill="#d9761c" stroke="#fff"/>'),
  talk: s('<path d="M6 10h52v32H32L18 56V42H6z" fill="#fffaf0"/><text x="32" y="35" font-size="24" font-family="Bungee" text-anchor="middle" fill="#d8213b" stroke="none">x2</text>'),
  badge: s('<path d="M32 4l8 9 12-1-1 12 9 8-9 8 1 12-12-1-8 9-8-9-12 1 1-12-9-8 9-8-1-12 12 1z" fill="#ffc94d"/><circle cx="32" cy="32" r="11" fill="#c8933a"/><path d="M32 25v14M25 32h14" stroke="#fffaf0"/>'),
  mirror: s('<path d="M4 46c10-2 14-10 22-12l12 8c8 4 18 2 20 10H4z" fill="#8a3a1c"/><circle cx="42" cy="20" r="14" fill="#bfe6ff" stroke="#c8933a" stroke-width="4"/><path d="M36 22l8-9M42 26l6-7" stroke="#fff"/>'),
};
