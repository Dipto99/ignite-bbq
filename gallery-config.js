/* =====================================================================
   IGNITE BBQ — CURATED GALLERY
   ---------------------------------------------------------------------
   You choose exactly which photos appear in the "Off The Smoker"
   gallery. Nothing is pulled from Instagram automatically.

   HOW TO ADD A PHOTO
   1. Save the photo (JPG or WebP) into the "images" folder.
      Tip: on Instagram, use your original photo from your phone, not a
      screenshot, so it stays sharp.
   2. Copy one of the { ... } blocks below, paste it where you want it
      to appear, and change the details.

   HOW TO REMOVE A PHOTO   Delete its { ... } block (including the comma).
   HOW TO REORDER          Move blocks up or down. Top = shown first.
   HOW TO FEATURE ONE      Set featured: true. It shows larger.

   FIELDS
   src        Path to the image (required).
   srcset     Optional smaller/larger versions for faster loading.
   width,     The photo's real size in pixels (used to keep the layout
   height     from jumping while it loads). Rough numbers are fine.
   alt        Short description of the photo for screen readers (required).
   caption    Optional text shown on hover and in the full-screen view.
   instagram  Optional link to the original Instagram post. Open the post
              on instagram.com, copy the address bar
              (looks like https://www.instagram.com/p/ABC123xyz/).
              If left empty, the photo links to your Instagram profile.
   featured   true or false.
   ===================================================================== */

window.IGNITE_GALLERY = [
  {
    src: "images/gallery-plating-1600.webp",
    srcset: "images/gallery-plating-800.webp 800w, images/gallery-plating-1600.webp 1200w",
    width: 1200,
    height: 1800,
    alt: "Pitmaster lifting a glazed rack of ribs off the smoker",
    caption: "Straight off the smoker",
    instagram: "",
    featured: true,
  },
  {
    src: "images/gallery-slicing-1600.webp",
    srcset: "images/gallery-slicing-800.webp 800w, images/gallery-slicing-1600.webp 1600w",
    width: 1800,
    height: 1200,
    alt: "Slicing a bark-crusted rack of beef back ribs",
    caption: "Slicing beef back ribs",
    instagram: "",
    featured: false,
  },
  {
    src: "images/gallery-board-1600.webp",
    srcset: "images/gallery-board-800.webp 800w, images/gallery-board-1600.webp 1277w",
    width: 1277,
    height: 1800,
    alt: "Board of beef ribs with roasted potatoes, slaw and house BBQ sauce",
    caption: "The full board",
    instagram: "",
    featured: false,
  },
  {
    src: "images/main-plate-1600.webp",
    srcset: "images/main-plate-800.webp 800w, images/main-plate-1600.webp 1600w",
    width: 3240,
    height: 2160,
    alt: "Ribs and herb roasted potatoes in a tray with a side of salad",
    caption: "Plated and ready to go",
    instagram: "",
    featured: false,
  },
  {
    src: "images/potatoes-1600.webp",
    srcset: "images/potatoes-800.webp 800w, images/potatoes-1600.webp 1600w",
    width: 1800,
    height: 1013,
    alt: "Crispy herb roasted potatoes",
    caption: "Herb roasted potatoes",
    instagram: "",
    featured: false,
  },
  {
    src: "images/salad-1600.webp",
    srcset: "images/salad-800.webp 800w, images/salad-1600.webp 1600w",
    width: 1800,
    height: 1013,
    alt: "Seasonal slaw with cucumber, red onion and cabbage",
    caption: "Seasonal salad",
    instagram: "",
    featured: false,
  },
];
