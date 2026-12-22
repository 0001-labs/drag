const scenes = {
  dunes: '<path fill="#f1c9cf" d="M0 0h400v300H0z"/><circle cx="292" cy="92" r="42" fill="#fff"/><path fill="#e57963" d="M0 190c70-50 130-52 200-12s130 30 200-18v140H0z"/><path fill="#a03b27" d="M0 236c90-42 150-20 220 6s120 22 180-6v64H0z"/><path fill="#781704" d="M0 278c120-26 250-20 400 0v22H0z"/>',
  harbour: '<path fill="#dcf2f9" d="M0 0h400v300H0z"/><path fill="#31a8ca" d="M0 178h400v122H0z"/><path fill="#00387f" d="M96 178h150l-22 34H124z"/><path fill="#fff" d="M168 42v126h-62z"/><path fill="#ff4438" d="M178 66v102h54z"/><path fill="#69d8fb" d="M0 226h180v6H0zM230 250h170v6H230zM60 274h140v6H60z"/>',
  citrus: '<path fill="#fde70c" d="M0 0h400v300H0z"/><circle cx="150" cy="156" r="104" fill="#fff"/><circle cx="150" cy="156" r="92" fill="#fec20d"/><path stroke="#fff" stroke-width="7" d="M150 64v184M58 156h184M85 91l130 130M215 91 85 221"/><circle cx="318" cy="86" r="54" fill="#b95b22"/><path fill="#388c00" d="M318 36c14-26 40-30 62-20-10 24-36 34-62 20z"/>',
  stairs: '<path fill="#ccccff" d="M0 0h400v300H0z"/><path fill="#594dff" d="M0 300V240h80v-54h80v-54h80V78h80V24h80v276z"/><path fill="#332b9b" d="M80 300v-60h80v-54h80v-54h80V78h80v222z" opacity=".55"/><circle cx="92" cy="84" r="30" fill="#ff5f5f"/>',
  moon: '<path fill="#181456" d="M0 0h400v300H0z"/><circle cx="246" cy="118" r="74" fill="#f9f6ef"/><circle cx="276" cy="100" r="66" fill="#181456"/><path fill="#4c41dc" d="m0 300 110-116 74 70 82-92 134 138z"/><circle cx="72" cy="66" r="3" fill="#fff"/><circle cx="128" cy="112" r="2" fill="#fff"/><circle cx="352" cy="52" r="3" fill="#fff"/><circle cx="336" cy="170" r="2" fill="#fff"/>',
  field: '<path fill="#e7eeea" d="M0 0h400v300H0z"/><path fill="#7cb598" d="M0 150h400v150H0z"/><path fill="#00714c" d="M200 150 20 300h70zM200 150l-60 150h50zM200 150l10 150h50zM200 150l130 150h70z"/><path fill="#fec20d" d="M250 150a50 50 0 0 1 100 0z"/>',
  tower: '<path fill="#f5aad1" d="M0 0h400v300H0z"/><path fill="#8d0068" d="M150 300V70l50-44 50 44v230z"/><path fill="#f9e7ef" d="M172 96h20v28h-20zM208 96h20v28h-20zM172 148h20v28h-20zM208 148h20v28h-20zM172 200h20v28h-20zM208 200h20v28h-20z"/><path fill="#cc1698" d="M250 300V150h84v150zM66 300V186h84v114z"/>',
  pool: '<path fill="#f3ecd8" d="M0 0h400v300H0z"/><path fill="#00878a" d="m90 60 270 0-50 180-270 0z"/><path fill="#00cfd3" d="m112 84 214 0-38 132-214 0z"/><path stroke="#fff" stroke-width="5" fill="none" d="M150 118q16-12 32 0t32 0 32 0M134 166q16-12 32 0t32 0 32 0"/><circle cx="330" cy="256" r="22" fill="#ff5f5f"/>',
} as const;

export type Scene = keyof typeof scenes;

export const sceneNames = Object.keys(scenes) as Scene[];

export const picture = (scene: Scene, label = ''): string =>
  `<svg class="picture" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${scenes[scene]}</svg>`;
