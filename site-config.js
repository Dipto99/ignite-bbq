/* =====================================================================
   IGNITE BBQ — SITE SETTINGS
   ---------------------------------------------------------------------
   This is the one file to edit for business details, event types and
   the rib animation. You don't need to touch index.html or script.js.
   Save the file and refresh the page to see changes.
   ===================================================================== */

window.IGNITE_CONFIG = {
  /* ---- Contact details ------------------------------------------- */

  // Instagram profile (verified: this is where the QR code on the site goes).
  instagramUrl: "https://www.instagram.com/ignitebbq.26/",
  instagramHandle: "@ignitebbq.26",

  // Main email for orders, catering and event bookings.
  email: "ignitebbq.sf@gmail.com",

  // Where "Book Us" inquiries are emailed if sending from the site fails
  // and the visitor uses the email fallback. (The main notification email
  // is set on Netlify with BOOKING_NOTIFY_EMAIL; see SETUP_GUIDE.md.)
  bookingEmail: "samirfa99@gmail.com",

  // TODO (placeholder): add your phone number to show a "Call us" button.
  // Leave it as "" to hide the phone number everywhere on the site.
  // Example: phone: "+1 (555) 123-4567",
  phone: "",

  /* ---- Book Us: event types ------------------------------------ */
  // Add, remove, rename or reorder these. They appear as tiles in the
  // "Book Us" section and as options in the booking form.
  eventTypes: [
    { name: "Festivals & Shows", blurb: "High-volume service with live fire and a line around the block." },
    { name: "Food Events", blurb: "Markets, food halls and tasting events." },
    { name: "Private Parties", blurb: "Birthdays, backyards and celebrations of every size." },
    { name: "Corporate Events", blurb: "Team lunches, launches and client events." },
    { name: "Community Events", blurb: "Fundraisers, block parties and local gatherings." },
    { name: "Pop-Up Events", blurb: "Collabs and one-off takeovers with other venues." },
  ],

  /* ---- Events we've done ------------------------------------- */
  // Shown as a sliding logo strip. Add, remove or reorder entries.
  // logo: image path (PNG with a transparent background looks best).
  // Leave logo as "" to show the name as text instead.
  // fit: "contain" for cut-out logos, "cover" for a cropped banner image.
  pastEvents: [
    { name: "Card Yard", note: "TCG & sport expos", logo: "images/events/cardyard.png", fit: "contain" },
    { name: "The LinkUp Market", note: "Fall Edition", logo: "images/events/linkup.png", fit: "contain" },
    { name: "TCG & Toy Show Mississauga", note: "Vendor spotlight", logo: "images/events/tcg-mississauga.jpg", fit: "contain" },
    { name: "Ace Active Zone", note: "Mississauga", logo: "images/events/ace-active-zone.png", fit: "contain" },
    // TODO: the Run the Hobby poster was too small to cut a clean logo from.
    // Save a sharper logo to images/events/runthehobby.png and set logo to that path.
    { name: "Run the Hobby", note: "Parkdale Hall, Toronto", logo: "", fit: "contain" },
  ],

  /* ---- Hero rib animation -------------------------------------- */
  // The hero is a layered scene: the rack from your reference image
  // (images/hero/rack-whole-*.webp and rack-exploded-*.webp) with falling
  // pieces from images/hero/pieces/ and live fire. See SETUP_GUIDE.md section 5.
  // The 76-frame storyboard sequence is kept in images/rib-sequence/ but is
  // not used by the current hero.
  ribSequence: {
    frameCount: 0,
    path: "images/rib-sequence/frame_{n}.webp",
    padDigits: 3,
  },

};
