# Ignite BBQ website, v2: setup and editing guide

The site is still plain HTML, CSS and JavaScript hosted on Netlify. There's no build step.
Your original v1 files are saved in `_original-backup/`.

## What changed in v2
- **Ordering:** every "Order Now" button now opens Instagram (@ignitebbq.26). The old
  online ordering, e-transfer and Stripe checkout are retired. `order.html` now forwards
  visitors to Instagram, so old links and QR codes still work.
- **Book Us:** this replaces the old Menu section. Visitors send an event inquiry through
  the form, and it gets saved to Netlify. You can read inquiries on `/admin.html`, and
  you can also have each one emailed to you (see step 3).
- **Contact section:** email, Instagram, an optional phone number and the QR code are
  shown in a large, easy-to-tap layout. On phones there's also a floating contact button.
- **Gallery:** you choose which photos appear by editing `gallery-config.js`.
- **Hero:** a scroll-driven scene that blends a photoreal whole rack into an exploded
  rack (ribs, sauce, spice) with falling pieces, smoke and embers, then back together
  over live fire. See section 5.

## Files you'll edit
| File | What it controls |
|---|---|
| `site-config.js` | Email, Instagram, **phone number**, event types, **events we've done (logo strip)**, rib animation frames |
| `gallery-config.js` | Gallery photos: which ones, their order, captions, Instagram post links, which one is featured |
| `index.html` | Text on the page, such as About Us copy and section headlines |

## Events we've done (logo strip)
Edit `pastEvents` in `site-config.js`. Each entry has a name, a short note, and a logo
image from `images/events/`. Leave the logo as `""` to show the name as text instead.
Run the Hobby is shown as text for now: the poster was too small to cut a sharp logo
from. Save a better copy as `images/events/runthehobby.png` and point to it.

## 1. Placeholders to fill in
- **Phone number:** in `site-config.js`, set `phone: "+1 ..."`. While it's empty, the
  phone number and "Call us" buttons stay hidden.
- **Instagram post links (optional):** in `gallery-config.js`, add each photo's post URL
  to `instagram:`. Until you do, the photos link to your Instagram profile.

## 2. Deploy
Upload the whole folder to GitHub (or drag it into Netlify), the same way as before.
Netlify reads `netlify.toml` automatically.

## 3. Netlify environment variables
Set these in **Netlify → Site configuration → Environment variables**, then redeploy once.

| Variable | Needed? | What it does |
|---|---|---|
| `ADMIN_KEY` | Yes | Password for `/admin.html` |
| `RESEND_API_KEY` | Recommended | Emails you each new event inquiry (free Resend account) |
| `BOOKING_NOTIFY_EMAIL` | Optional | Where inquiry emails go. The default is samirfa99@gmail.com |
| `FROM_EMAIL` | Optional | Sender address. The default is Resend's test sender, `onboarding@resend.dev`. That sender can only deliver to the email address on your Resend account, so either sign up for Resend with ignitebbq.sf@gmail.com or verify your own domain in Resend. |

`STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` aren't used anymore. You can delete them.

Even without Resend, every inquiry is saved and shows up on `/admin.html`.

## 4. Managing the gallery
Open `gallery-config.js`. Each photo is one `{ ... }` block:
```js
{
  src: "images/my-new-photo.jpg",   // put the file in the images folder
  width: 1200, height: 1600,        // the photo's size, roughly
  alt: "Brisket sliced on a board", // short description
  caption: "Saturday's brisket",    // optional
  instagram: "https://www.instagram.com/p/XXXXXXXX/", // optional
  featured: false,                  // true = shown big
},
```
- To **add** a photo, copy a block and change it.
- To **remove** one, delete its block.
- To **reorder**, move blocks up or down.
- `srcset` is optional. Leave it out for new photos.

Why the gallery doesn't pull from Instagram automatically: Meta shut down the simple
Instagram API (Basic Display) in December 2024. The remaining option, the Instagram Graph
API, needs a Business or Creator account, a Meta developer app and access tokens that
have to be refreshed. It would also fetch every post, not just the ones you choose. A
hand-picked list is free, fast, doesn't depend on Instagram, and keeps you in control.

## 5. Hero animation: how it's built, and how to upgrade it
The hero is a layered scene drawn on a canvas. Every layer moves with the scroll
position, so scrolling back up plays it in reverse:
- **Back:** smoke and a warm glow.
- **Middle:** the rib rack from your reference image. It starts whole, explodes into ribs,
  sauce and spice, then comes back together (`images/hero/rack-whole-*.webp` and
  `rack-exploded-*.webp`).
- **Falling pieces:** wings, ribs, chillies, rosemary and sauce drops fall and spin at
  different speeds on two depth layers (`images/hero/pieces/`). Far pieces are smaller,
  darker and softly blurred.
- **Front:** salt, spice and embers drift through.

**The fire** at the end is drawn live, not from an image. Layered noise is coloured like
real flame (deep red, orange, gold, pale yellow) on a small buffer and scaled up softly,
so it rolls and licks upward. It is calmer behind the centred headline and fuller at the
sides. Phones refresh it at about 30 fps to save battery.

**To make it sharper**, replace any file in `images/hero/pieces/` with a high-res
transparent PNG or WebP of the same name (at least 800 pixels on the long side). No code
changes are needed.

The 76-frame storyboard sequence (`images/rib-sequence/`) is kept on disk but is not used.
You can delete that folder if you don't plan to bring it back.

Make sure you have the rights to the reference images before you publish them,
especially if they came from a stock or AI image service.

## 6. Checking the site
If you have Node.js installed, run `npm run check` (or `node tools/check-site.mjs`). It
looks for missing images, broken in-page links and JavaScript errors.

## 7. Files you can delete (optional)
These are retired v1 files. Each is now a harmless stub that returns "moved to Instagram":
`netlify/functions/create-order.js`, `create-checkout-session.js`, `stripe-webhook.js`,
`get-capacity.js`, `get-order-status.js`, and `BACKEND-SETUP.md`.
Also unused: `images/rib-sequence/` (the storyboard sequence), and
`images/hero/pieces/flame-l.webp` and `flame-r.webp` (replaced by the live fire).
Also unused: `images/rack.webp` (the old v2 cut-out), `dessert.jpg` and `firepit.png` (these looked like stock photos, so I left
them off the site).
Keep `get-orders.js` while you still want to see old v1 orders on the admin page.
