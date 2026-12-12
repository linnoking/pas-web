import type { ComponentType, SVGProps } from "react";

/**
 * PAS icon surface.
 *
 * Original glyphs: Iconly Free, Light style, 24 × 24 grid.
 * https://web.iconly.pro/?is_free=1 — free icon set by Iconly Pro.
 *
 * A few symbols are not in the free set (menu, minus, refresh, weather).
 * Those are local line drawings on the same 24px grid at 1.5px stroke.
 */
export type IconName =
  | "home"
  | "edit"
  | "receipt"
  | "scan"
  | "chart"
  | "store"
  | "calendar"
  | "info"
  | "streak"
  | "search"
  | "arrow-right"
  | "arrow-left"
  | "arrow-up-right"
  | "arrow-down-right"
  | "chevron-right"
  | "check"
  | "plus"
  | "minus"
  | "close"
  | "bell"
  | "user"
  | "settings"
  | "pin"
  | "clock"
  | "sun"
  | "cloud"
  | "cloud-rain"
  | "cloud-rain-heavy"
  | "bulb"
  | "trophy"
  | "refresh"
  | "alert"
  | "logout"
  | "bag"
  | "menu";

type GlyphProps = SVGProps<SVGSVGElement>;

const Glyph = ({ children, ...props }: GlyphProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    {children}
  </svg>
);

const Home = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.500000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M6.65721519,18.7714023 L6.65721519,15.70467 C6.65719744,14.9246392 7.29311743,14.2908272 8.08101266,14.2855921 L10.9670886,14.2855921 C11.7587434,14.2855921 12.4005063,14.9209349 12.4005063,15.70467 L12.4005063,15.70467 L12.4005063,18.7809263 C12.4003226,19.4432001 12.9342557,19.984478 13.603038,20 L15.5270886,20 C17.4451246,20 19,18.4606794 19,16.5618312 L19,16.5618312 L19,7.8378351 C18.9897577,7.09082692 18.6354747,6.38934919 18.0379747,5.93303245 L11.4577215,0.685301154 C10.3049347,-0.228433718 8.66620456,-0.228433718 7.51341772,0.685301154 L0.962025316,5.94255646 C0.362258604,6.39702249 0.00738668938,7.09966612 0,7.84735911 L0,16.5618312 C0,18.4606794 1.55487539,20 3.47291139,20 L5.39696203,20 C6.08235439,20 6.63797468,19.4499381 6.63797468,18.7714023 L6.63797468,18.7714023"></path>
      </g>
      </g>
  </Glyph>
);

const Edit = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(3.000000, 3.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="10.7473996" y1="17.4429051" x2="18" y2="17.4429051"></line>
      <path d="M9.7800071,0.794792587 C10.5556498,-0.132213323 11.949987,-0.268144478 12.8962256,0.491732963 C12.9485416,0.532957985 14.6294799,1.83878843 14.6294799,1.83878843 C15.6689776,2.46719147 15.9919725,3.80310504 15.3493946,4.8225887 C15.3152754,4.877184 5.81194644,16.7644749 5.81194644,16.7644749 C5.49577537,17.1588981 5.01583223,17.3917638 4.50290722,17.3973347 L0.863527997,17.4430165 L0.0435303654,13.9723153 C-0.0713375414,13.4843002 0.0435303654,12.9717729 0.359701436,12.5773497 L9.7800071,0.794792587 Z"></path>
      <line x1="8.02082217" y1="3.00088838" x2="13.4730672" y2="7.18801364"></line>
      </g>
      </g>
  </Glyph>
);

const Receipt = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <path d="M16.9357 19.9023L17.6956 20.2661C18.4944 20.6485 19.4187 20.0657 19.4177 19.1793L19.408 6.92492C19.408 4.50225 18.0604 3 15.6417 3H8.34252C5.91791 3 4.59955 4.50225 4.59955 6.92492L4.58203 19.1774C4.58106 20.0638 5.50537 20.6475 6.30514 20.2642L7.05919 19.9032C7.51259 19.6853 8.03701 19.6697 8.50306 19.8604L10.6494 20.7351C11.5144 21.0883 12.4844 21.0883 13.3494 20.7351L15.4918 19.8604C15.9579 19.6697 16.4823 19.6853 16.9357 19.9023Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.25586 14.4531H14.3639" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.66602 9.83875L11.2082 11.3809L14.3644 8.22461" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </Glyph>
);

const Scan = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(1.500000, 3.350100)" stroke="currentColor" strokeWidth="1.5">
      <line x1="21" y1="9.4555" x2="0" y2="9.4555"></line>
      <path d="M19.1299,5.245 L19.1299,3.732 C19.1299,1.671 17.4589,1.77635684e-15 15.3969,1.77635684e-15 L14.1919,1.77635684e-15"></path>
      <path d="M1.8701,5.245 L1.8701,3.732 C1.8701,1.671 3.5411,1.77635684e-15 5.6031,1.77635684e-15 L6.8391,1.77635684e-15"></path>
      <path d="M19.1299,9.4545 L19.1299,13.5285 C19.1299,15.5905 17.4589,17.2615 15.3969,17.2615 L14.1919,17.2615"></path>
      <path d="M1.8701,9.4545 L1.8701,13.5285 C1.8701,15.5905 3.5411,17.2615 5.6031,17.2615 L6.8391,17.2615"></path>
      </g>
      </g>
  </Glyph>
);

const Chart = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="5.37142857" y1="8.20171265" x2="5.37142857" y2="15.0618459"></line>
      <line x1="10.0380952" y1="4.91912464" x2="10.0380952" y2="15.0618459"></line>
      <line x1="14.6285714" y1="11.8268316" x2="14.6285714" y2="15.0618459"></line>
      <path d="M14.6857143,0 L5.31428571,0 C2.04761905,0 0,2.31208373 0,5.58515699 L0,14.414843 C0,17.6879163 2.03809524,20 5.31428571,20 L14.6857143,20 C17.9619048,20 20,17.6879163 20,14.414843 L20,5.58515699 C20,2.31208373 17.9619048,0 14.6857143,0 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Store = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.500000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M0.7501,0.7499 L2.8301,1.1099 L3.7931,12.5829 C3.8701,13.5199 4.6531,14.2389 5.5931,14.2359094 L16.5021,14.2359094 C17.3991,14.2379 18.1601,13.5779 18.2871,12.6899 L19.2361,6.1319 C19.3421,5.3989 18.8331,4.7189 18.1011,4.6129 C18.0371,4.6039 3.1641,4.5989 3.1641,4.5989"></path>
      <line x1="12.1251" y1="8.2948" x2="14.8981" y2="8.2948"></line>
      <path d="M5.1544,17.7025 C5.4554,17.7025 5.6984,17.9465 5.6984,18.2465 C5.6984,18.5475 5.4554,18.7915 5.1544,18.7915 C4.8534,18.7915 4.6104,18.5475 4.6104,18.2465 C4.6104,17.9465 4.8534,17.7025 5.1544,17.7025 Z" fill="currentColor"></path>
      <path d="M16.4347,17.7025 C16.7357,17.7025 16.9797,17.9465 16.9797,18.2465 C16.9797,18.5475 16.7357,18.7915 16.4347,18.7915 C16.1337,18.7915 15.8907,18.5475 15.8907,18.2465 C15.8907,17.9465 16.1337,17.7025 16.4347,17.7025 Z" fill="currentColor"></path>
      </g>
      </g>
  </Glyph>
);

const Calendar = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(3.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="0.0926400664" y1="7.40425532" x2="17.9165888" y2="7.40425532"></line>
      <line x1="13.4420736" y1="11.3096927" x2="13.4513376" y2="11.3096927"></line>
      <line x1="9.00461445" y1="11.3096927" x2="9.01387846" y2="11.3096927"></line>
      <line x1="4.55789127" y1="11.3096927" x2="4.56715527" y2="11.3096927"></line>
      <line x1="13.4420736" y1="15.1962175" x2="13.4513376" y2="15.1962175"></line>
      <line x1="9.00461445" y1="15.1962175" x2="9.01387846" y2="15.1962175"></line>
      <line x1="4.55789127" y1="15.1962175" x2="4.56715527" y2="15.1962175"></line>
      <line x1="13.0437213" y1="-2.26485497e-14" x2="13.0437213" y2="3.29078014"></line>
      <line x1="4.96550756" y1="-2.26485497e-14" x2="4.96550756" y2="3.29078014"></line>
      <path d="M13.2382655,1.57919622 L4.77096342,1.57919622 C1.83427331,1.57919622 0,3.21513002 0,6.22222222 L0,15.2718676 C0,18.3262411 1.83427331,20 4.77096342,20 L13.2290015,20 C16.1749556,20 18,18.3546099 18,15.3475177 L18,6.22222222 C18.0092289,3.21513002 16.1842196,1.57919622 13.2382655,1.57919622 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Info = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor">
      <path d="M14.3341,0.7501 L5.6651,0.7501 C2.6441,0.7501 0.7501,2.8891 0.7501,5.9161 L0.7501,14.0841 C0.7501,17.1111 2.6351,19.2501 5.6651,19.2501 L14.3331,19.2501 C17.3641,19.2501 19.2501,17.1111 19.2501,14.0841 L19.2501,5.9161 C19.2501,2.8891 17.3641,0.7501 14.3341,0.7501 Z" strokeWidth="1.5"></path>
      <line x1="9.9947" y1="14.0001" x2="9.9947" y2="10.0001" strokeWidth="1.5"></line>
      <line x1="9.9899" y1="6.2043" x2="9.9999" y2="6.2043" strokeWidth="2"></line>
      </g>
      </g>
  </Glyph>
);

const Streak = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(3.000000, 3.500000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M10.1042564,0.67700614 L11.9316681,4.32775597 C12.1107648,4.68615589 12.4564632,4.93467388 12.8573484,4.99218218 L16.9453359,5.58061527 C17.9553583,5.72643988 18.3572847,6.95054503 17.6263201,7.65194084 L14.6701824,10.4924399 C14.3796708,10.7717659 14.2474307,11.173297 14.3161539,11.5676396 L15.0137982,15.5778163 C15.1856062,16.5698344 14.1297683,17.3266846 13.2269958,16.8573759 L9.57321374,14.9626829 C9.21502023,14.7768079 8.78602103,14.7768079 8.42678626,14.9626829 L4.77300425,16.8573759 C3.87023166,17.3266846 2.81439382,16.5698344 2.98724301,15.5778163 L3.68384608,11.5676396 C3.75256926,11.173297 3.62032921,10.7717659 3.32981762,10.4924399 L0.373679928,7.65194084 C-0.357284727,6.95054503 0.0446417073,5.72643988 1.05466409,5.58061527 L5.14265161,4.99218218 C5.54353679,4.93467388 5.89027643,4.68615589 6.06937319,4.32775597 L7.89574356,0.67700614 C8.34765049,-0.225668713 9.65234951,-0.225668713 10.1042564,0.67700614 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Search = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <circle cx="9.76659044" cy="9.76659044" r="8.9885584"></circle>
      <line x1="16.0183067" y1="16.4851259" x2="19.5423342" y2="20.0000001"></line>
      </g>
      </g>
  </Glyph>
);

const ArrowRight = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(12.000000, 12.000000) rotate(-90.000000) translate(-12.000000, -12.000000) translate(5.500000, 4.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="6.7743" y1="15.75" x2="6.7743" y2="0.75"></line>
      <polyline points="12.7987 9.7002 6.7747 15.7502 0.7497 9.7002"></polyline>
      </g>
      </g>
  </Glyph>
);

const ArrowLeft = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(12.000000, 12.000000) rotate(-270.000000) translate(-12.000000, -12.000000) translate(5.500000, 4.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="6.7743" y1="15.75" x2="6.7743" y2="0.75"></line>
      <polyline points="12.7987 9.7002 6.7747 15.7502 0.7497 9.7002"></polyline>
      </g>
      </g>
  </Glyph>
);

const ArrowUpRight = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(12.000000, 12.000000) rotate(-180.000000) translate(-12.000000, -12.000000) translate(5.500000, 4.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="6.7743" y1="15.75" x2="6.7743" y2="0.75"></line>
      <polyline points="12.7987 9.7002 6.7747 15.7502 0.7497 9.7002"></polyline>
      </g>
      </g>
  </Glyph>
);

const ArrowDownRight = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(5.500000, 4.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="6.7743" y1="15.75" x2="6.7743" y2="0.75"></line>
      <polyline points="12.7987 9.7002 6.7747 15.7502 0.7497 9.7002"></polyline>
      </g>
      </g>
  </Glyph>
);

const ChevronRight = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(12.000000, 12.000000) rotate(-90.000000) translate(-12.000000, -12.000000) translate(5.000000, 8.500000)" stroke="currentColor" strokeWidth="1.5">
      <polyline points="14 0 7 7 0 0"></polyline>
      </g>
      </g>
  </Glyph>
);

const Check = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M14.3344,0.7502 L5.6654,0.7502 C2.6444,0.7502 0.7504,2.8892 0.7504,5.9162 L0.7504,14.0842 C0.7504,17.1112 2.6354,19.2502 5.6654,19.2502 L14.3334,19.2502 C17.3644,19.2502 19.2504,17.1112 19.2504,14.0842 L19.2504,5.9162 C19.2504,2.8892 17.3644,0.7502 14.3344,0.7502 Z"></path>
      <polyline points="6.4399 10.0002 8.8139 12.3732 13.5599 7.6272"></polyline>
      </g>
      </g>
  </Glyph>
);

const Plus = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="10" y1="6.32730733" x2="10" y2="13.6536632"></line>
      <line x1="13.6666667" y1="9.99048525" x2="6.33333333" y2="9.99048525"></line>
      <path d="M14.6857143,0 L5.31428571,0 C2.04761905,0 0,2.31208373 0,5.58515699 L0,14.414843 C0,17.6879163 2.03809524,20 5.31428571,20 L14.6857143,20 C17.9619048,20 20,17.6879163 20,14.414843 L20,5.58515699 C20,2.31208373 17.9619048,0 14.6857143,0 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Close = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <line x1="12.3955" y1="7.5949" x2="7.6035" y2="12.3869"></line>
      <line x1="12.397" y1="12.3898" x2="7.601" y2="7.5928"></line>
      <path d="M14.3345,0.7502 L5.6655,0.7502 C2.6445,0.7502 0.7505,2.8892 0.7505,5.9162 L0.7505,14.0842 C0.7505,17.1112 2.6355,19.2502 5.6655,19.2502 L14.3335,19.2502 C17.3645,19.2502 19.2505,17.1112 19.2505,14.0842 L19.2505,5.9162 C19.2505,2.8892 17.3645,0.7502 14.3345,0.7502 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Bell = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(3.500000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M8.5,15.8476424 C14.13923,15.8476424 16.7480515,15.1242108 17,12.220506 C17,9.31879687 15.1811526,9.50539234 15.1811526,5.94511102 C15.1811526,3.16414015 12.5452291,-1.86517468e-14 8.5,-1.86517468e-14 C4.4547709,-1.86517468e-14 1.81884743,3.16414015 1.81884743,5.94511102 C1.81884743,9.50539234 0,9.31879687 0,12.220506 C0.252952291,15.135187 2.86177374,15.8476424 8.5,15.8476424 Z"></path>
      <path d="M10.8887931,18.8572176 C9.52465753,20.3719337 7.3966462,20.3898948 6.0194615,18.8572176"></path>
      </g>
      </g>
  </Glyph>
);

const User = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(4.814286, 2.814476)" stroke="currentColor">
      <path d="M7.17047619,12.531714 C3.30285714,12.531714 -4.08562073e-14,13.1164759 -4.08562073e-14,15.4583807 C-4.08562073e-14,17.8002854 3.28190476,18.4059997 7.17047619,18.4059997 C11.0380952,18.4059997 14.34,17.8202854 14.34,15.479333 C14.34,13.1383807 11.0590476,12.531714 7.17047619,12.531714 Z" strokeWidth="1.5"></path>
      <path d="M7.17047634,9.19142857 C9.70857158,9.19142857 11.7657144,7.13333333 11.7657144,4.5952381 C11.7657144,2.05714286 9.70857158,-5.32907052e-15 7.17047634,-5.32907052e-15 C4.6323811,-5.32907052e-15 2.574259,2.05714286 2.574259,4.5952381 C2.56571443,7.1247619 4.60952396,9.18285714 7.13809539,9.19142857 L7.17047634,9.19142857 Z" strokeWidth="1.42857143"></path>
      </g>
      </g>
  </Glyph>
);

const Settings = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.500000, 1.500000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M18.3066362,6.12356982 L17.6842106,5.04347829 C17.1576365,4.12955711 15.9906873,3.8142761 15.0755149,4.33867279 L15.0755149,4.33867279 C14.6398815,4.59529992 14.1200613,4.66810845 13.6306859,4.54104256 C13.1413105,4.41397667 12.7225749,4.09747295 12.4668193,3.66132725 C12.3022855,3.38410472 12.2138742,3.06835005 12.2105264,2.74599544 L12.2105264,2.74599544 C12.2253694,2.22917739 12.030389,1.72835784 11.6700024,1.3576252 C11.3096158,0.986892553 10.814514,0.777818938 10.2974829,0.778031878 L9.04347831,0.778031878 C8.53694532,0.778031878 8.05129106,0.97987004 7.69397811,1.33890085 C7.33666515,1.69793166 7.13715288,2.18454839 7.13958814,2.69107553 L7.13958814,2.69107553 C7.12457503,3.73688099 6.27245786,4.57676682 5.22654465,4.57665906 C4.90419003,4.57331126 4.58843537,4.48489995 4.31121284,4.32036615 L4.31121284,4.32036615 C3.39604054,3.79596946 2.22909131,4.11125048 1.70251717,5.02517165 L1.03432495,6.12356982 C0.508388616,7.03634945 0.819378585,8.20256183 1.72997713,8.73226549 L1.72997713,8.73226549 C2.32188101,9.07399614 2.68650982,9.70554694 2.68650982,10.3890161 C2.68650982,11.0724852 2.32188101,11.704036 1.72997713,12.0457667 L1.72997713,12.0457667 C0.820534984,12.5718952 0.509205679,13.7352837 1.03432495,14.645309 L1.03432495,14.645309 L1.6659039,15.7345539 C1.9126252,16.1797378 2.3265816,16.5082503 2.81617164,16.6473969 C3.30576167,16.7865435 3.83061824,16.7248517 4.27459956,16.4759726 L4.27459956,16.4759726 C4.71105863,16.2212969 5.23116727,16.1515203 5.71931837,16.2821523 C6.20746948,16.4127843 6.62321383,16.7330005 6.87414191,17.1716248 C7.03867571,17.4488473 7.12708702,17.764602 7.13043482,18.0869566 L7.13043482,18.0869566 C7.13043482,19.1435014 7.98693356,20.0000001 9.04347831,20.0000001 L10.2974829,20.0000001 C11.3504633,20.0000001 12.2054882,19.1490783 12.2105264,18.0961099 L12.2105264,18.0961099 C12.2080776,17.5879925 12.4088433,17.0999783 12.7681408,16.7406809 C13.1274382,16.3813834 13.6154524,16.1806176 14.1235699,16.1830664 C14.4451523,16.1916732 14.7596081,16.2797208 15.0389017,16.4393593 L15.0389017,16.4393593 C15.9516813,16.9652957 17.1178937,16.6543057 17.6475973,15.7437072 L17.6475973,15.7437072 L18.3066362,14.645309 C18.5617324,14.2074528 18.6317479,13.6859659 18.5011783,13.1963297 C18.3706086,12.7066935 18.0502282,12.2893121 17.6109841,12.0366133 L17.6109841,12.0366133 C17.17174,11.7839145 16.8513595,11.3665332 16.7207899,10.876897 C16.5902202,10.3872608 16.6602358,9.86577384 16.9153319,9.42791767 C17.0812195,9.13829096 17.3213574,8.89815312 17.6109841,8.73226549 L17.6109841,8.73226549 C18.5161253,8.20284891 18.8263873,7.04344892 18.3066362,6.13272314 L18.3066362,6.13272314 L18.3066362,6.12356982 Z"></path>
      <circle cx="9.67505726" cy="10.3890161" r="2.63615562"></circle>
      </g>
      </g>
  </Glyph>
);

const Pin = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(4.500000, 3.000000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M10,7.50050782 C10,6.11923624 8.88076376,5 7.50050782,5 C6.11923624,5 5,6.11923624 5,7.50050782 C5,8.88076376 6.11923624,10 7.50050782,10 C8.88076376,10 10,8.88076376 10,7.50050782 Z"></path>
      <path d="M7.49951162,18 C6.30103536,18 0,12.8983747 0,7.5632901 C0,3.38663602 3.357101,0 7.49951162,0 C11.6419223,0 15,3.38663602 15,7.5632901 C15,12.8983747 8.69798789,18 7.49951162,18 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Clock = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M19.2498,10.0005 C19.2498,15.1095 15.1088,19.2505 9.9998,19.2505 C4.8908,19.2505 0.7498,15.1095 0.7498,10.0005 C0.7498,4.8915 4.8908,0.7505 9.9998,0.7505 C15.1088,0.7505 19.2498,4.8915 19.2498,10.0005 Z"></path>
      <polyline points="13.4314 12.9429 9.6614 10.6939 9.6614 5.8469"></polyline>
      </g>
      </g>
  </Glyph>
);

const Bulb = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <polygon points="6.27002291 12.9519451 7.86270027 7.86270027 12.9519451 6.27002291 11.3592678 11.3592678"></polygon>
      <circle cx="9.61098403" cy="9.61098403" r="9.61098403"></circle>
      </g>
      </g>
  </Glyph>
);

const Trophy = (props: GlyphProps) => (
  <Glyph viewBox="0 0 25 25" {...props}>
      <path fillRule="evenodd" clipRule="evenodd" d="M10.1642 3.64538L12.8984 5.36173C13.1684 5.53052 13.5045 5.55553 13.797 5.42954L16.8007 4.14814C17.2842 3.93471 17.8489 4.15464 18.0623 4.63808C18.1493 4.83586 18.167 5.05817 18.1119 5.26736L17.2812 8.40093C17.1984 8.70745 17.274 9.0342 17.4839 9.27288L19.6037 11.6947C19.9517 12.1028 19.9024 12.7155 19.4943 13.0635C19.3333 13.2002 19.1325 13.2807 18.9218 13.2932L15.6767 13.5143C15.3573 13.5365 15.0689 13.7118 14.9022 13.9852L13.2359 17.8541C12.962 18.3148 12.3666 18.4658 11.906 18.192C11.7243 18.0832 11.5831 17.9194 11.5037 17.7235L10.3042 13.6378C10.1887 13.3428 9.9334 13.1252 9.62385 13.0572L6.45754 12.3537C5.94223 12.2378 5.61762 11.7267 5.73307 11.2107C5.7805 10.9997 5.89853 10.8105 6.06741 10.6745L8.58754 8.5976C8.83399 8.39597 8.96649 8.08604 8.9416 7.76822L8.6779 4.549C8.64101 4.00911 9.04883 3.54198 9.58872 3.50508C9.79005 3.49089 9.99093 3.53987 10.1642 3.64538Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M16.836 21.7767V19.0221C16.836 18.7483 16.614 18.5264 16.3402 18.5264H9.16322C8.88943 18.5264 8.66748 18.7483 8.66748 19.0221V21.7767" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6.93604 21.7764H18.5618" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M18.3613 16.4343L18.633 16.7324" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M7.1377 16.4343L6.866 16.7324" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </Glyph>
);

const Alert = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor">
      <path d="M10.0001,0.7501 C15.1081,0.7501 19.2501,4.8911 19.2501,10.0001 C19.2501,15.1081 15.1081,19.2501 10.0001,19.2501 C4.8911,19.2501 0.7501,15.1081 0.7501,10.0001 C0.7501,4.8911 4.8911,0.7501 10.0001,0.7501 Z" strokeWidth="1.5"></path>
      <line x1="9.9952" y1="6.2042" x2="9.9952" y2="10.6232" strokeWidth="1.5"></line>
      <line x1="9.995" y1="13.7961" x2="10.005" y2="13.7961" strokeWidth="2"></line>
      </g>
      </g>
  </Glyph>
);

const Logout = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(2.000000, 2.000000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M13.016,5.3895 L13.016,4.4565 C13.016,2.4215 11.366,0.7715 9.331,0.7715 L4.456,0.7715 C2.422,0.7715 0.772,2.4215 0.772,4.4565 L0.772,15.5865 C0.772,17.6215 2.422,19.2715 4.456,19.2715 L9.341,19.2715 C11.37,19.2715 13.016,17.6265 13.016,15.5975 L13.016,14.6545"></path>
      <line x1="19.8095" y1="10.0214" x2="7.7685" y2="10.0214"></line>
      <polyline points="16.8812 7.1063 19.8092 10.0213 16.8812 12.9373"></polyline>
      </g>
      </g>
  </Glyph>
);

const Bag = (props: GlyphProps) => (
  <Glyph viewBox="0 0 24 24" {...props}>
      <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(3.000000, 2.500000)" stroke="currentColor" strokeWidth="1.5">
      <path d="M12.7729,6.80503597 L12.7729,3.77303597 C12.7729,1.68903597 11.0839,-1.42108547e-14 9.0009,-1.42108547e-14 C6.9169,-0.00896402892 5.2199,1.67203597 5.2109,3.75603597 L5.2109,3.77303597 L5.2109,6.80503597"></path>
      <path d="M13.7422153,18.500336 L4.2577847,18.500336 C1.90569395,18.500336 0,16.595336 0,14.245336 L0,8.72933597 C0,6.37933597 1.90569395,4.47433597 4.2577847,4.47433597 L13.7422153,4.47433597 C16.094306,4.47433597 18,6.37933597 18,8.72933597 L18,14.245336 C18,16.595336 16.094306,18.500336 13.7422153,18.500336 Z"></path>
      </g>
      </g>
  </Glyph>
);

const Minus = (props: GlyphProps) => (
  <Glyph {...props}>
    <path d="M5.5 12h13" />
  </Glyph>
);

const Sun = (props: GlyphProps) => (
  <Glyph {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3.75v2M12 18.25v2M3.75 12h2M18.25 12h2M5.64 5.64l1.42 1.42M16.94 16.94l1.42 1.42M18.36 5.64l-1.42 1.42M7.06 16.94l-1.42 1.42" />
  </Glyph>
);

const Cloud = (props: GlyphProps) => (
  <Glyph {...props}>
    <path d="M7.2 18h9.3a3.3 3.3 0 0 0 .3-6.58 5 5 0 0 0-9.6-1.2A3.5 3.5 0 0 0 7.2 18Z" />
  </Glyph>
);

const CloudRain = (props: GlyphProps) => (
  <Glyph {...props}>
    <path d="M7.2 15.5h9.3a3.3 3.3 0 0 0 .3-6.58 5 5 0 0 0-9.6-1.2A3.5 3.5 0 0 0 7.2 15.5Z" />
    <path d="m9 18.5-1 2M13 18.5l-1 2M17 18.5l-1 2" />
  </Glyph>
);

const CloudRainHeavy = (props: GlyphProps) => (
  <Glyph {...props}>
    <path d="M7.2 14.5h9.3a3.3 3.3 0 0 0 .3-6.58 5 5 0 0 0-9.6-1.2A3.5 3.5 0 0 0 7.2 14.5Z" />
    <path d="m8 17.5-1.5 2.5M12 17.5l-1.5 2.5M16 17.5l-1.5 2.5M10 20l-.5 1M14 20l-.5 1" />
  </Glyph>
);

const Refresh = (props: GlyphProps) => (
  <Glyph {...props}>
    <path d="M19 8a7.5 7.5 0 1 0 .2 6.3" />
    <path d="M19 3.5V8h-4.5" />
  </Glyph>
);

const Menu = (props: GlyphProps) => (
  <Glyph {...props}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Glyph>
);

const MAP: Record<IconName, ComponentType<GlyphProps>> = {
  home: Home,
  edit: Edit,
  receipt: Receipt,
  scan: Scan,
  chart: Chart,
  store: Store,
  calendar: Calendar,
  info: Info,
  streak: Streak,
  search: Search,
  "arrow-right": ArrowRight,
  "arrow-left": ArrowLeft,
  "arrow-up-right": ArrowUpRight,
  "arrow-down-right": ArrowDownRight,
  "chevron-right": ChevronRight,
  check: Check,
  plus: Plus,
  minus: Minus,
  close: Close,
  bell: Bell,
  user: User,
  settings: Settings,
  pin: Pin,
  clock: Clock,
  sun: Sun,
  cloud: Cloud,
  "cloud-rain": CloudRain,
  "cloud-rain-heavy": CloudRainHeavy,
  bulb: Bulb,
  trophy: Trophy,
  refresh: Refresh,
  alert: Alert,
  logout: Logout,
  bag: Bag,
  menu: Menu,
};

export type IconProps = {
  name: IconName;
  size?: 16 | 20 | 24 | 32;
  className?: string;
  label?: string;
};

/** The only icon entry point used by PAS screens. */
export const Icon = ({ name, size = 20, className, label }: IconProps) => {
  const Component = MAP[name];
  return (
    <Component
      width={size}
      height={size}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
};
