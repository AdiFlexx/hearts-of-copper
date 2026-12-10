/* Hearts of Copper – zusätzliche Symbole: Waffen, Schiffe, Forschung und Fokusse
   Gleicher Stil wie die Grundsymbole in ui.js: 24×24, Strich, .d = Halbton-Fläche, .s = volle Fläche. */
(function () {
  'use strict';
  const H = window.HOC, UI = H.UI, D = H.D;
  const W = 'M2 21.2c1.7.8 3.3.8 5 0s3.3-.8 5 0 3.3.8 5 0 3.3-.8 5 0';
  const X = {
    // ---------------- Ausrüstung ----------------
    w_inf: '<g transform="rotate(-35 12 12)"><path class="d" d="M1.5 12.6l5.2-1.6v3.8l-4.4 1.2z"/><path d="M1.5 12.6l5.2-1.6v3.8l-4.4 1.2zM6.7 11h8.6v2.3H6.7M15.3 11.8h7.2M9.4 13.3v1.6h1.8M12.2 11V9.4h1.6"/></g>',
    w_art: '<path class="d" d="M8.2 12.4l12.6-5.9.9 2-12.6 5.9z"/><path d="M8.2 12.4l12.6-5.9.9 2-12.6 5.9zM5.6 8.4l3 6.4M6.6 19L2.4 21.4"/><circle class="d" cx="9.2" cy="16.6" r="3.6"/><circle cx="9.2" cy="16.6" r="3.6"/><circle class="s" cx="9.2" cy="16.6" r="1"/>',
    w_truck: '<path class="d" d="M2.5 15.5V8.6c0-.9.7-1.6 1.6-1.6h8.9v8.5z"/><path d="M2.5 15.5V8.6c0-.9.7-1.6 1.6-1.6h8.9v8.5M13 15.5V10h4.3l3.2 3.4v2.1M1.8 15.5h19.4M6.4 7v8.5M9.7 7v8.5"/><path class="s" d="M14.4 11.3h2.4l1.7 1.9h-4.1z"/><circle class="d" cx="6.3" cy="17.7" r="2"/><circle cx="6.3" cy="17.7" r="2"/><circle class="d" cx="16.8" cy="17.7" r="2"/><circle cx="16.8" cy="17.7" r="2"/>',
    w_tank: '<rect class="d" x="2.5" y="14" width="19" height="5.6" rx="2.8"/><rect x="2.5" y="14" width="19" height="5.6" rx="2.8"/><path d="M4.2 14l1.6-2.8h12.4l1.6 2.8M8.2 11.2V9.1c0-.9.7-1.5 1.5-1.5h4.6l1.5 1.5v2.1M15.8 9.2h6.2"/><circle class="s" cx="6.3" cy="16.8" r="1.1"/><circle class="s" cx="10.1" cy="16.8" r="1.1"/><circle class="s" cx="13.9" cy="16.8" r="1.1"/><circle class="s" cx="17.7" cy="16.8" r="1.1"/>',
    w_fighter: '<path class="d" d="M10.8 9.4C6.8 9.5 3.6 10.4 2.4 12.2c2.9.9 5.6 1.2 8.4 1.2zM13.2 9.4c4 .1 7.2 1 8.4 2.8-2.9.9-5.6 1.2-8.4 1.2z"/><path d="M10.8 9.4C6.8 9.5 3.6 10.4 2.4 12.2c2.9.9 5.6 1.2 8.4 1.2M13.2 9.4c4 .1 7.2 1 8.4 2.8-2.9.9-5.6 1.2-8.4 1.2M12 4.4c.9 0 1.3 1.2 1.3 2.6v10.6l2.4 1.4v1.3l-3.7-.8-3.7.8V19l2.4-1.4V7c0-1.4.4-2.6 1.3-2.6zM9.8 2.8h4.4"/>',
    w_bomber: '<path class="d" d="M1.8 10.4h20.4v2.6H1.8z"/><path d="M1.8 10.4h20.4v2.6H1.8zM12 2.6c1 0 1.5 1.2 1.5 2.6v13.4l2.5 1.3v1.4l-4-.7-4 .7v-1.4l2.5-1.3V5.2c0-1.4.5-2.6 1.5-2.6z"/><rect class="s" x="5.2" y="7.6" width="2" height="6.6" rx="1"/><rect class="s" x="16.8" y="7.6" width="2" height="6.6" rx="1"/>',
    w_strat: '<path class="d" d="M1.5 13.4L12 9.8l10.5 3.6v2L12 12.6 1.5 15.4z"/><path d="M1.5 13.4L12 9.8l10.5 3.6v2L12 12.6 1.5 15.4zM12 2.4c1 0 1.5 1.2 1.5 2.6v13.8l2.6 1.4v1.4l-4.1-.8-4.1.8v-1.4l2.6-1.4V5c0-1.4.5-2.6 1.5-2.6z"/><path class="s" d="M4.3 11.4h1.7v2.6H4.3zM7.6 10.3h1.7v2.6H7.6zM14.7 10.3h1.7v2.6h-1.7zM18 11.4h1.7v2.6H18z"/>',
    // ---------------- Bataillone ----------------
    b_inf: '<path class="d" d="M4.2 15.2c0-4.9 3.5-8.7 7.8-8.7s7.8 3.8 7.8 8.7z"/><path d="M4.2 15.2c0-4.9 3.5-8.7 7.8-8.7s7.8 3.8 7.8 8.7M2.4 15.2h19.2M7.6 15.4c.6 2.8 2.4 4.4 4.4 4.4s3.8-1.6 4.4-4.4M12 6.5V4.6"/>',
    b_geb: '<path class="d" d="M1.8 20.5l6.8-11 3.7 5.6 2.6-3.6 7.3 9z"/><path d="M1.8 20.5l6.8-11 3.7 5.6 2.6-3.6 7.3 9zM6.3 13.2l2.3 1.2 1.7-1.6"/><path class="s" d="M17.8 1.8l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"/>',
    b_pak: '<path class="d" d="M4.6 9.4l3.2-1 2.1 5.7-3.2 1z"/><path d="M4.6 9.4l3.2-1 2.1 5.7-3.2 1zM9.4 12.4h11.4M20.8 11.1v2.6M6.4 18.8L2.4 21.2"/><circle class="d" cx="9.6" cy="17.4" r="2.8"/><circle cx="9.6" cy="17.4" r="2.8"/>',
    // ---------------- Schiffe ----------------
    s_dd: '<path class="d" d="M1.5 14.6h21l-2.6 3.8H4.4z"/><path d="M1.5 14.6h21l-2.6 3.8H4.4zM6.5 14.6v-2.4h4v2.4M8.4 12.2V8.6M13 14.6v-3.4h2v3.4M17.6 14.6v-1.4h2.4M' + W.slice(1) + '"/>',
    s_ca: '<path class="d" d="M1.5 14.4h21l-2.4 4.2H4.2z"/><path d="M1.5 14.4h21l-2.4 4.2H4.2zM9 14.4V9.8h4.4v4.6M11.2 9.8V6.2M14.6 14.4v-3.8h1.8v3.8M4 14.4v-1.6h2.6v1.6M4 13.4H1.8M17.4 14.4v-1.6H20v1.6M20 13.4h2.2"/>',
    s_bb: '<path class="d" d="M1.5 14.2h21l-2.6 4.6H4.2z"/><path d="M1.5 14.2h21l-2.6 4.6H4.2zM9.4 14.2V8.6h3.8v5.6M10.1 8.6V5.4h2.4v3.2M11.3 5.4V2.6M14.6 14.2v-3.6h2v3.6M3.4 14.2V12h3.4v2.2M3.4 12.8H1.2M17.4 14.2V12h3.4v2.2M20.8 12.8h2"/>',
    s_cv: '<path class="d" d="M2.5 14.6h19l-2.2 4H4.7z"/><path d="M2.5 14.6h19l-2.2 4H4.7zM1.5 12.6h21v2H1.5zM15.6 12.6V8.8h2.6v3.8M16.9 8.8V6.2M5.4 10.6h3.6M7.2 9.2v2.6"/>',
    s_ss: '<path class="d" d="M2.5 15.6c0-1.5 1.9-2.4 3.9-2.4h11.2c2 0 3.9.9 3.9 2.4S19.6 18 17.6 18H6.4c-2 0-3.9-.9-3.9-2.4z"/><path d="M2.5 15.6c0-1.5 1.9-2.4 3.9-2.4h11.2c2 0 3.9.9 3.9 2.4S19.6 18 17.6 18H6.4c-2 0-3.9-.9-3.9-2.4zM9.2 13.2v-2.8h4.2l.9 2.8M11.2 10.4V6.4H13M' + W.slice(1) + '"/>',
    // ---------------- Forschung ----------------
    t_mg: '<path class="d" d="M3.6 8.4h10v3.6h-10z"/><path d="M3.6 8.4h10v3.6h-10zM13.6 9.4h4.2M17.8 8.8v2.2M17.8 10.2h3.8M3.6 10.2H1.8M8.6 12v2.6M8.6 14.6l-4.4 6M8.6 14.6l4.4 6M8.6 14.6v6"/>',
    t_mortar: '<path class="d" d="M7 17.4L14.6 5.5l2.4 1.5-7.6 11.9z"/><path d="M7 17.4L14.6 5.5l2.4 1.5-7.6 11.9zM3.4 20.6h8.4M12.8 12.2l3.8 8.4M12.8 12.2l-1.2 8.4"/>',
    t_apc: '<path class="d" d="M3 14.4v-3.8l2-2h9.4v5.8z"/><path d="M3 14.4v-3.8l2-2h9.4v5.8M14.4 14.4v-3h3.6l2.8 3M2.4 14.4h19"/><rect class="d" x="2.6" y="15.4" width="11" height="4.6" rx="2.3"/><rect x="2.6" y="15.4" width="11" height="4.6" rx="2.3"/><circle class="d" cx="18" cy="17.7" r="2.3"/><circle cx="18" cy="17.7" r="2.3"/>',
    t_night: '<path class="d" d="M14.4 3.4a8.8 8.8 0 1 0 6.2 14.8 7.2 7.2 0 0 1-6.2-14.8z"/><path d="M14.4 3.4a8.8 8.8 0 1 0 6.2 14.8 7.2 7.2 0 0 1-6.2-14.8z"/><path class="s" d="M19.2 3.4l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    t_eng: '<g transform="rotate(45 12 12)"><path class="d" d="M8.4 13h7.2v4.4c0 2.2-1.6 4.1-3.6 4.9-2-.8-3.6-2.7-3.6-4.9z"/><path d="M8.4 13h7.2v4.4c0 2.2-1.6 4.1-3.6 4.9-2-.8-3.6-2.7-3.6-4.9zM12 13V2.8M9.4 2.8h5.2"/></g>',
    t_bridge: '<path class="d" d="M1.8 9.6h20.4V12H1.8z"/><path d="M1.8 9.6h20.4V12H1.8zM3.2 9.6V6.8M8 9.6V6.8M12 9.6V6.8M16 9.6V6.8M20.8 9.6V6.8M2 6.8h20M3.6 18.2C5 14.4 8.2 12 12 12s7 2.4 8.4 6.2M2 21.2c1.7.8 3.3.8 5 0s3.3-.8 5 0 3.3.8 5 0 3.3-.8 5 0"/>',
    t_supply: '<path class="d" d="M3.5 8L12 4l8.5 4v9L12 21l-8.5-4z"/><path d="M3.5 8L12 4l8.5 4v9L12 21l-8.5-4zM3.5 8L12 12l8.5-4M12 12v9M7.8 6l8.4 4.1v3.6"/>',
    t_para: '<path class="d" d="M3 10.5C3 6.4 7 3 12 3s9 3.4 9 7.5z"/><path d="M3 10.5C3 6.4 7 3 12 3s9 3.4 9 7.5zM3 10.5l7.4 7M21 10.5l-7.4 7M9 10.5l2 6.8M15 10.5l-2 6.8"/><rect class="s" x="10.3" y="17.2" width="3.4" height="3.8" rx=".9"/>',
    t_med: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path class="s" d="M10.4 6.6h3.2v3.8h3.8v3.2h-3.8v3.8h-3.2v-3.8H6.6v-3.2h3.8z"/>',
    t_radio: '<rect class="d" x="4" y="9" width="16" height="11.5" rx="1.6"/><rect x="4" y="9" width="16" height="11.5" rx="1.6"/><path d="M8.6 9L5.6 2.8M14 12.8h3.2M14 16.4h3.2"/><circle cx="9" cy="14.7" r="2.4"/>',
    t_recon: '<circle class="d" cx="6.8" cy="15.6" r="4"/><circle class="d" cx="17.2" cy="15.6" r="4"/><circle cx="6.8" cy="15.6" r="4"/><circle cx="17.2" cy="15.6" r="4"/><path d="M3.4 13.4L5.2 6h3.6l1.4 6.4M20.6 13.4L18.8 6h-3.6l-1.4 6.4M10.6 14.6h2.8"/>',
    t_ltank: '<rect class="d" x="4" y="14.6" width="16" height="5" rx="2.5"/><rect x="4" y="14.6" width="16" height="5" rx="2.5"/><path d="M5.4 14.6l1.2-2.4h10.8l1.2 2.4M9.4 12.2V9.6h4.6l.8 2.6M14 10.8h4.4"/><circle class="s" cx="7.4" cy="17.1" r="1"/><circle class="s" cx="12" cy="17.1" r="1"/><circle class="s" cx="16.6" cy="17.1" r="1"/>',
    t_htank: '<rect class="d" x="1.5" y="14" width="21" height="6" rx="3"/><rect x="1.5" y="14" width="21" height="6" rx="3"/><path d="M2.8 14l1.8-3.2h14.8l1.8 3.2M6.4 10.8V7.4l1.8-1.8h6.6l1.6 1.8v3.4M16.4 7.6h6.2M22.6 6.6v2"/><circle class="s" cx="5" cy="17" r="1.2"/><circle class="s" cx="9.6" cy="17" r="1.2"/><circle class="s" cx="14.4" cy="17" r="1.2"/><circle class="s" cx="19" cy="17" r="1.2"/>',
    t_wrench: '<path class="d" d="M15.2 3.4a5 5 0 0 0-5.6 6.7L3.3 16.4a2 2 0 0 0 2.8 2.8l6.3-6.3a5 5 0 0 0 6.7-5.6l-3 3-2.6-.5-.5-2.6z"/><path d="M15.2 3.4a5 5 0 0 0-5.6 6.7L3.3 16.4a2 2 0 0 0 2.8 2.8l6.3-6.3a5 5 0 0 0 6.7-5.6l-3 3-2.6-.5-.5-2.6z"/>',
    t_stug: '<rect class="d" x="2.5" y="14.2" width="19" height="5.4" rx="2.7"/><rect x="2.5" y="14.2" width="19" height="5.4" rx="2.7"/><path d="M3.8 14.2L5.2 10h9.6l2.6 4.2M15.8 11.8h6.4"/><circle class="s" cx="6.4" cy="16.9" r="1.1"/><circle class="s" cx="10.2" cy="16.9" r="1.1"/><circle class="s" cx="14" cy="16.9" r="1.1"/><circle class="s" cx="17.8" cy="16.9" r="1.1"/>',
    t_howitzer: '<path class="d" d="M8.4 14.6L17.8 3.6l2.4 2-9.4 11z"/><path d="M8.4 14.6L17.8 3.6l2.4 2-9.4 11zM3 20.5h15.4M5 20.5l2-4.6h7l2 4.6"/><circle class="s" cx="7.2" cy="20.5" r="1.4"/><circle class="s" cx="13.8" cy="20.5" r="1.4"/>',
    t_rocket: '<path class="d" d="M12 2.4c2.5 2.1 3.7 5.1 3.7 8.8v5.6H8.3v-5.6c0-3.7 1.2-6.7 3.7-8.8z"/><path d="M12 2.4c2.5 2.1 3.7 5.1 3.7 8.8v5.6H8.3v-5.6c0-3.7 1.2-6.7 3.7-8.8zM8.3 12.6l-3.1 4v3.2l3.1-3M15.7 12.6l3.1 4v3.2l-3.1-3M10.4 19.2l1.6 2.6 1.6-2.6"/>',
    t_blitz: '<path class="d" d="M13.8 2.5L5 13.6h5.8L9.2 21.5l9.8-12.4h-5.8z"/><path d="M13.8 2.5L5 13.6h5.8L9.2 21.5l9.8-12.4h-5.8z"/>',
    t_barrage: '<path class="d" d="M12 2.5l1.9 4.6 4.6-2-1.6 4.8 4.6 2.1-4.6 2.1 1.6 4.8-4.6-2L12 21.5l-1.9-4.6-4.6 2 1.6-4.8L2.5 12l4.6-2.1-1.6-4.8 4.6 2z"/><path d="M12 2.5l1.9 4.6 4.6-2-1.6 4.8 4.6 2.1-4.6 2.1 1.6 4.8-4.6-2L12 21.5l-1.9-4.6-4.6 2 1.6-4.8L2.5 12l4.6-2.1-1.6-4.8 4.6 2z"/><circle class="s" cx="12" cy="12" r="2.4"/>',
    t_deep: '<path class="d" d="M2.5 5l6 7-6 7h4l6-7-6-7z"/><path d="M2.5 5l6 7-6 7h4l6-7-6-7zM11.5 5l6 7-6 7M16 5l6 7-6 7"/>',
    t_convoy: '<path class="d" d="M1.5 15h21l-2.8 4H4.3z"/><path d="M1.5 15h21l-2.8 4H4.3zM3.6 15v-3h4v3M8.6 15v-3h4v3M15.4 15V8.4h3.4V15M17.1 8.4V5.6M5.6 12V8.6l5 3.4"/>',
    t_landing: '<path class="d" d="M2.5 14.6h14.6l4.6-4.2-.6 5.4-2.6 3.4H4.6z"/><path d="M2.5 14.6h14.6l4.6-4.2-.6 5.4-2.6 3.4H4.6z"/><circle class="s" cx="6.4" cy="12.6" r="1.3"/><circle class="s" cx="10" cy="12.6" r="1.3"/><circle class="s" cx="13.6" cy="12.6" r="1.3"/><path d="' + W + '"/>',
    t_periscope: '<path class="d" d="M10.6 15.4V6.2h4.8v2.6h-2v6.6z"/><path d="M10.6 15.4V6.2h4.8v2.6h-2v6.6M15.4 7.5h2.6M2 16.5c1.7.9 3.3.9 5 0s3.3-.9 5 0 3.3.9 5 0 3.3-.9 5 0M2 20.5c1.7.9 3.3.9 5 0s3.3-.9 5 0 3.3.9 5 0 3.3-.9 5 0"/>',
    t_strike: '<circle class="d" cx="15" cy="15" r="6.2"/><circle cx="15" cy="15" r="6.2"/><circle class="s" cx="15" cy="15" r="1.8"/><path d="M2.8 2.8l9.6 9.6M12.4 12.4H6.8M12.4 12.4V6.8"/>',
    t_jet: '<path class="d" d="M12 2.4l1.4 4.6v3.6l8.6 6v1.8l-8.6-2.6v3.2l2.4 1.8v1.4L12 21l-3.8 1.2v-1.4l2.4-1.8v-3.2L2 18.4v-1.8l8.6-6V7z"/><path d="M12 2.4l1.4 4.6v3.6l8.6 6v1.8l-8.6-2.6v3.2l2.4 1.8v1.4L12 21l-3.8 1.2v-1.4l2.4-1.8v-3.2L2 18.4v-1.8l8.6-6V7z"/>',
    t_hfighter: '<path class="d" d="M2.6 11h18.8v2.4H2.6z"/><path d="M2.6 11h18.8v2.4H2.6zM12 4.6c.9 0 1.4 1 1.4 2.2v11.4l2.2 1.2v1.2l-3.6-.6-3.6.6v-1.2l2.2-1.2V6.8c0-1.2.5-2.2 1.4-2.2zM11 2.2v1.6M13 2.2v1.6"/><rect class="s" x="6" y="7.8" width="2" height="7" rx="1"/><rect class="s" x="16" y="7.8" width="2" height="7" rx="1"/>',
    t_cas: '<path d="M2.6 5.8l3.6 2.6 5.8-1.2 5.8 1.2 3.6-2.6M12 2.6c.8 0 1.2.9 1.2 2v5.2l-1.2 1-1.2-1V4.6c0-1.1.4-2 1.2-2z"/><path class="d" d="M12 14c1.6 0 2.6 1.7 2.6 3.7s-1 3.7-2.6 3.7-2.6-1.7-2.6-3.7S10.4 14 12 14z"/><path d="M12 14c1.6 0 2.6 1.7 2.6 3.7s-1 3.7-2.6 3.7-2.6-1.7-2.6-3.7S10.4 14 12 14zM10.2 14.4l-.8-1.8h5.2l-.8 1.8"/>',
    t_navair: '<path class="d" d="M2.5 6.2h19v2.2h-19z"/><path d="M2.5 6.2h19v2.2h-19zM12 2.4c.8 0 1.2.8 1.2 1.9v7.1l1.8 1v1l-3-.5-3 .5v-1l1.8-1V4.3c0-1.1.4-1.9 1.2-1.9zM6 16h10.5l2 1-2 1H6zM6 16l-1.4-1v4L6 18M' + W.slice(1) + '"/>',
    t_airsup: '<circle class="d" cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="8.6"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4M12 8.2v7.6M8.4 11.4h7.2M10.4 15.4h3.2"/>',
    t_bombs: '<path class="d" d="M6 8.5c1.2 0 2 1.3 2 2.9s-.8 3.1-2 3.1-2-1.5-2-3.1.8-2.9 2-2.9zM12 12c1.2 0 2 1.3 2 2.9s-.8 3.1-2 3.1-2-1.5-2-3.1.8-2.9 2-2.9zM18 8.5c1.2 0 2 1.3 2 2.9s-.8 3.1-2 3.1-2-1.5-2-3.1.8-2.9 2-2.9z"/><path d="M6 8.5c1.2 0 2 1.3 2 2.9s-.8 3.1-2 3.1-2-1.5-2-3.1.8-2.9 2-2.9zM12 12c1.2 0 2 1.3 2 2.9s-.8 3.1-2 3.1-2-1.5-2-3.1.8-2.9 2-2.9zM18 8.5c1.2 0 2 1.3 2 2.9s-.8 3.1-2 3.1-2-1.5-2-3.1.8-2.9 2-2.9zM4.8 8.6L4.2 7h3.6l-.6 1.6M10.8 12.1l-.6-1.6h3.6l-.6 1.6M16.8 8.6L16.2 7h3.6l-.6 1.6M6 2.4V5M12 5.4V8M18 2.4V5M2.5 21h19"/>',
    t_computer: '<rect class="d" x="3.5" y="2.5" width="17" height="19" rx="1.4"/><rect x="3.5" y="2.5" width="17" height="19" rx="1.4"/><circle cx="8.4" cy="8.2" r="3"/><circle cx="15.6" cy="8.2" r="3"/><circle class="s" cx="8.4" cy="8.2" r=".9"/><circle class="s" cx="15.6" cy="8.2" r=".9"/><path d="M6.5 14.5h11M6.5 17.6h2M10.5 17.6h2M14.5 17.6h3"/>',
    t_radar: '<path class="d" d="M4.4 5.6a10 10 0 0 0 14 14z"/><path d="M4.4 5.6a10 10 0 0 0 14 14zM11.4 12.6L16 8M8.6 17.4L6 21.4h6.4M15.4 3.2a5.6 5.6 0 0 1 5.4 5.4"/><circle class="s" cx="16.2" cy="7.8" r="1.3"/>',
    t_cipher: '<circle class="d" cx="7.4" cy="12" r="4.4"/><circle cx="7.4" cy="12" r="4.4"/><circle class="s" cx="7.4" cy="12" r="1.3"/><path d="M11.8 12h9.7M18.2 12v3.6M21.5 12v2.6M15.2 12v2.2"/>',
    t_atom: '<ellipse cx="12" cy="12" rx="9.6" ry="3.7"/><ellipse cx="12" cy="12" rx="9.6" ry="3.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.6" ry="3.7" transform="rotate(-60 12 12)"/><circle class="s" cx="12" cy="12" r="2"/>',
    t_assembly: '<rect x="2.5" y="15.4" width="19" height="4.6" rx="2.3"/><circle class="s" cx="5.2" cy="17.7" r="1"/><circle class="s" cx="12" cy="17.7" r="1"/><circle class="s" cx="18.8" cy="17.7" r="1"/><rect class="d" x="4.5" y="9.6" width="5" height="5"/><rect x="4.5" y="9.6" width="5" height="5"/><rect class="d" x="13.5" y="9.6" width="5" height="5"/><rect x="13.5" y="9.6" width="5" height="5"/><path d="M11.4 3.4v4M9.6 5.8l1.8 1.8 1.8-1.8"/>',
    t_plan: '<rect class="d" x="4.5" y="4" width="15" height="17.5" rx="1.6"/><rect x="4.5" y="4" width="15" height="17.5" rx="1.6"/><path d="M9 4V2.6h6V4M7.6 17l3.2-3.8 2.6 2.2 3.4-5"/>',
    t_conc: '<rect class="d" x="8.6" y="8.6" width="6.8" height="6.8" rx=".6"/><rect x="8.6" y="8.6" width="6.8" height="6.8" rx=".6"/><path d="M2.6 2.6l4.2 4.2M6.8 3.2v3.6H3.2M21.4 2.6l-4.2 4.2M17.2 3.2v3.6h3.6M2.6 21.4l4.2-4.2M6.8 20.8v-3.6H3.2M21.4 21.4l-4.2-4.2M17.2 20.8v-3.6h3.6"/>',
    t_disp: '<path class="d" d="M2.5 2.5h5.4v5.4H2.5zM16.1 2.5h5.4v5.4h-5.4zM2.5 16.1h5.4v5.4H2.5zM16.1 16.1h5.4v5.4h-5.4z"/><path d="M2.5 2.5h5.4v5.4H2.5zM16.1 2.5h5.4v5.4h-5.4zM2.5 16.1h5.4v5.4H2.5zM16.1 16.1h5.4v5.4h-5.4zM9.8 9.8l-1.4-1.4M14.2 9.8l1.4-1.4M9.8 14.2l-1.4 1.4M14.2 14.2l1.4 1.4"/><circle class="s" cx="12" cy="12" r="1.7"/>',
    t_mine: '<path class="d" d="M6.6 4.4c5.2-1.4 10.2.6 13.4 5.2-4.2-1.8-8.8-2.8-13.4-5.2z"/><path d="M6.6 4.4c5.2-1.4 10.2.6 13.4 5.2-4.2-1.8-8.8-2.8-13.4-5.2zM13 6.6L4 20.6"/><path class="s" d="M14.4 21.4l1.6-3.6 3.4.4 1.8 3.2z"/>',
    // ---------------- Politik ----------------
    f_crown: '<path class="d" d="M3.4 8.2l4.4 4 4.2-6.6 4.2 6.6 4.4-4-1.9 10.6H5.3z"/><path d="M3.4 8.2l4.4 4 4.2-6.6 4.2 6.6 4.4-4-1.9 10.6H5.3zM5.3 21.2h13.4"/><circle class="s" cx="3.4" cy="7.4" r="1.3"/><circle class="s" cx="12" cy="4.4" r="1.3"/><circle class="s" cx="20.6" cy="7.4" r="1.3"/>',
    f_vote: '<rect class="d" x="3.5" y="11.5" width="17" height="10" rx="1.2"/><rect x="3.5" y="11.5" width="17" height="10" rx="1.2"/><path d="M7.4 14.5h9.2M9.4 14.5V3.8h5.2v10.7M11 7h2M11 9.8h2"/>',
    f_torch: '<path class="d" d="M12 2.4c2.4 2.2 3.6 4.1 3.6 6a3.6 3.6 0 0 1-7.2 0c0-1.1.5-2.1 1.4-3 .3 1.1.9 1.7 1.7 1.9-.3-1.9 0-3.4.5-4.9z"/><path d="M12 2.4c2.4 2.2 3.6 4.1 3.6 6a3.6 3.6 0 0 1-7.2 0c0-1.1.5-2.1 1.4-3 .3 1.1.9 1.7 1.7 1.9-.3-1.9 0-3.4.5-4.9zM8.4 13h7.2l-1.8 8.6h-3.6z"/>',
    f_rings: '<circle class="d" cx="8.6" cy="12" r="5.6"/><circle cx="8.6" cy="12" r="5.6"/><circle cx="15.4" cy="12" r="5.6"/>',
    f_scroll: '<path class="d" d="M5.5 2.8h9l4 4v14.4h-13z"/><path d="M5.5 2.8h9l4 4v14.4h-13zM14.5 2.8v4h4M8.5 9.5h7M8.5 12.5h7M8.5 15.5h3.5"/><circle class="s" cx="15.6" cy="17.6" r="2"/>',
  };
  UI.ICX = X;
  const base = UI.ico;
  UI.ico = (n, cls) => (X[n] ? '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24">' + X[n] + '</svg>' : base(n, cls));

  // ---------------- Zuordnungen ----------------
  UI.EQIC = { inf: 'w_inf', art: 'w_art', truck: 'w_truck', tank: 'w_tank', fighter: 'w_fighter', bomber: 'w_bomber', strat: 'w_strat' };
  UI.BNIC = { inf: 'b_inf', geb: 'b_geb', art: 'w_art', pak: 'b_pak', flak: 'aa', mot: 'w_truck', pz: 'w_tank' };
  UI.SHIPIC = { dd: 's_dd', ca: 's_ca', bb: 's_bb', cv: 's_cv', ss: 's_ss' };
  UI.BLDIC = { civ: 'civ', mil: 'mil', dock: 'dock', ref: 'ref', infra: 'infra', fort: 'fort', air: 'air', port: 'port', hub: 'hub', aa: 'aa' };
  // Divisionsvorlage → Symbol ihres wichtigsten Bataillons
  UI.tplIco = (t) => { if (!t || !t.b) return 'army'; let best = null, bw = -1; for (const k in t.b) { const w = t.b[k] * (k === 'pz' ? 3 : k === 'mot' || k === 'geb' ? 1.5 : 1); if (w > bw) { bw = w; best = k; } } return UI.BNIC[best] || 'army'; };
  // Forschung: jede Linie hat ein Symbol, besondere Technologien ein eigenes
  const LANE = {
    inf: ['w_inf', 't_mg', 'w_truck', 'b_geb'], sup: ['t_eng', 't_supply', 't_med', 't_radio', 't_recon'], pz: ['t_ltank', 'w_tank', 't_htank', 't_wrench'],
    art: ['w_art', 'b_pak', 'aa', 't_howitzer'], ldoc: ['t_blitz', 't_barrage', 't_deep', 'group'], nav: ['s_dd', 's_ca', 's_bb', 's_cv', 's_ss', 't_convoy', 'dock'],
    ndoc: ['port', 't_periscope', 't_strike'], air: ['w_fighter', 't_hfighter', 't_cas', 't_navair', 'w_bomber', 'w_strat'], adoc: ['t_airsup', 'target', 't_bombs'],
    ele: ['t_computer', 't_radar', 't_cipher', 't_rocket', 't_atom'], ind: ['gear', 't_assembly', 'build', 't_plan', 't_conc', 't_disp', 't_mine', 'ref'],
  };
  const TECH = { sup2: 't_mortar', sup3: 'b_pak', sup4: 'b_pak', mech: 't_apc', mech2: 't_apc', mech3: 't_apc', nacht: 't_night', sturm: 'b_inf', feldbef: 'fort', pio3: 't_bridge', log3: 'infra', log4: 't_para',
    aufkl2: 't_apc', amph: 't_landing', pzr: 't_radio', stug: 't_stug', jagdpz: 't_stug', diesel: 'gear', art35: 'target', art4: 't_rocket', sfl: 't_stug', flak4: 'target', sonar: 't_radar',
    land1: 't_landing', land2: 't_landing', cvl: 's_cv', jet: 't_jet', nachtj: 't_night', tac3: 't_jet', radio: 't_radio', rkt2: 't_jet', atom3: 'nuke', synth2: 'oil', res1: 't_mine' };
  UI.techIco = (t) => (t && (TECH[t.id] || (LANE[t.cat] && LANE[t.cat][t.l]))) || 'tech';
  // Eigenheiten und Modifikatoren → Symbol nach dem stärksten positiven Effekt
  const MODK = { research: 'tech', atk: 'army', def: 'army', org: 'army', orgRegen: 'army', speed: 'army', pzAtk: 'w_tank', bk: 'army', trainSpeed: 'b_inf', infAp: 'w_inf', coreDef: 'fort', capLimit: 'stab', invasion: 't_landing',
    airAtk: 'air', aaDef: 'aa', carrierAir: 's_cv', cas: 't_cas', navAtk: 'navy', dockOut: 'dock', asw: 's_dd', prodOut: 'prod', prodCap: 'prod', conCiv: 'civ', conMil: 'mil', conSpeed: 'build', resOut: 't_mine',
    mpFactor: 'mp', ws: 'ws', stab: 'stab', ppGain: 'pp', supplyUse: 't_supply', consGoods: 'civ', justify: 'flag' };
  const NEGGOOD = { supplyUse: 1, consGoods: 1, justify: 1 };
  const modIco = (m) => { let best = null, bw = 0; for (const k in m) { const v = (NEGGOOD[k] ? -1 : 1) * m[k]; if (v > bw && MODK[k]) { bw = v; best = k; } } return best ? MODK[best] : 'star'; };
  const parseMod = (txt) => { const o = {}; for (const x of txt.matchAll(/(\w+):\s*(-?[\d.]+)/g)) o[x[1]] = +x[2]; return o; };
  // Eigenheiten mit politischer Bedeutung
  const SPIC = { raete: 'star', nep: 'star', permrev: 'star', commune: 'star', anarch: 'star', revnat: 'f_torch', ironguard: 'f_torch', kingsparty: 'f_crown', savoia: 'f_crown', habsburg: 'f_crown', monarchy: 'f_crown',
    rechtsstaat: 'f_vote', firstam: 'f_vote', folkhem: 'civ', guerilla: 'b_inf', homearmy: 'b_inf', mannerheim: 'fort', fortress: 'fort', sanacja: 'pol', kemalist: 'pol', etatism: 'prod', preussen: 'b_inf', machtkampf: 'pol' };
  const IDEO = { dem: 'f_vote', com: 'star', fas: 'f_torch', neu: 'pol' };
  const MONO = /Kaiser|König|Monarch|Krone|Habsburg|Thron|Zar\b|Hohenzollern|Savoyen|Regent/, MONON = /Kaiser(?!-Wilhelm)|König|Monarch|Krönung|Krone|Thron|Habsburg/;
  // Fokus: Symbol aus der Wirkung ableiten (Feld „ic“ geht vor)
  UI.focusIco = (f) => {
    if (f.ic) return f.ic; if (f._ic) return f._ic;
    const s = f.fx ? String(f.fx) : '', txt = f.n + ' ' + (f.d || '');
    const ideo = (k) => (k !== 'com' && MONO.test(txt) ? 'f_crown' : IDEO[k] || 'pol');
    let m, r = null;
    if (MONON.test(f.n)) r = 'f_crown';
    else if (/\b(?:gov|regime)\(c/.test(s)) r = (m = s.match(/\b(?:gov|regime)\(c,\s*\{[^}]*?ideo:\s*'(\w+)'/)) ? ideo(m[1]) : MONO.test(txt) ? 'f_crown' : 'pol';
    else if (/\batom|nuke|manhattan/i.test(s + ' ' + f.id)) r = 'nuke';
    else if (f.prep || /\bplan\(c|declareWar/.test(s)) r = 'sword';
    else if (/\bbund\(|createFaction|joinFaction|\bjoin\(c|\.invite\(/.test(s)) r = 'f_rings';
    else if (/pakt|abkommen|vertrag|konferenz|konkordat|frieden/i.test(f.n) || /\.nap\(|\bpeace\(/.test(s)) r = 'f_scroll';
    else if (/\bgive\(|transfer\(|\bfire\(|annex\w*\(|D\.SCRIPT\.\w+\(/.test(s)) r = 'flag';
    else if (/\bguar\(|guarantee\(/.test(s)) r = 'stab';
    else if ((m = s.match(/\bpop(?:Shift)?\([^,]+,\s*'(\w+)'/))) r = ideo(m[1]);
    else if ((m = s.match(/ships\([^,]+,\s*'(\w+)'/))) r = UI.SHIPIC[m[1]] || 'navy';
    else if ((m = s.match(/\bgain\([^,]+,\s*'(\w+)'/))) r = UI.EQIC[m[1]] || 'army';
    else if ((m = s.match(/\bdivs\(c,\s*'(\w+)'/))) r = UI.BNIC[D.TPL[m[1]] ? D.TPL[m[1]].ic : m[1]] || 'army';
    else if ((m = s.match(/\bfac\(c,\s*'(\w+)'/))) r = UI.BLDIC[m[1]] || 'prod';
    else if (/\bfort\(/.test(s)) r = 'fort';
    else if ((m = s.match(/(?:\bbld\([^,]+|bestBuildProv\(c),\s*'(\w+)'/))) r = UI.BLDIC[m[1]] || 'build';
    else if (/\.infra\b/.test(s)) r = 'infra';
    else if ((m = s.match(/\btech\(c,\s*'(\w+)'/))) r = UI.techIco(D.TECH[m[1]]);
    else if (/\bslot\b|c\.rs\s*=/.test(s)) r = 'tech';
    else if ((m = s.match(/\bsp\(c,\s*'(\w+)'/))) r = SPIC[m[1]] || (D.SPIRIT[m[1]] ? modIco(D.SPIRIT[m[1]].m || {}) : 'star');
    else if ((m = s.match(/\bmod\(c,\s*\{([^}]*)\}/))) r = modIco(parseMod(m[1]));
    else if (/\blaw\(/.test(s)) r = 'mp';
    else if (/\bws\(/.test(s)) r = 'ws';
    else if (/\bstab\(|\brsp\(/.test(s)) r = 'stab';
    else if (/\bpp\(/.test(s)) r = 'pp';
    else if (/\brel(?:All)?\(/.test(s)) r = 'dip';
    return (f._ic = r || 'focus');
  };
})();
