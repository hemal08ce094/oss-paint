# OSS

Website for OSS, a one stop solution for paint, painters and supplies. Plain HTML, CSS and JavaScript, no build step. Hosted on GitHub Pages.

- `index.html`, `style.css`: the page
- `service.html`, `js/service.js`: price comparison for each service (`service.html?s=interior`)
- `js/prices.js`: the starting price list for India, with sources and the date each was read
- `js/market.js`: reads prices, from the Google Sheet when it is connected and from `js/prices.js` until then
- `js/products.js`: the product list in four groups
- `js/cart.js`, `js/lead.js`: the cart and sending leads
- `img/logo.svg`: the OSS logo. On the home page a pen path in `index.html` writes it out
- `js/state.js`, `js/scenes.js`: colours, and painting the walls in the two hero photos
- `js/app.js`: colour picker, calculator and quote form
- `js/tins.js`, `img/tins/`: the buckets in the calculator, rendered in Blender for this site
- `js/motion.js`: scroll motion (GSAP, Lenis)
- `config.js`: where quote requests are sent
- `backend/`: the Google Sheets script and how to connect it

Run it locally with `python3 -m http.server 8000`, then open http://localhost:8000.

Never commit lead data. This repository is public.

## Photo credits

Photos are from Unsplash, under the [Unsplash License](https://unsplash.com/license). Some are cropped, recoloured or extended for this site. They are stock photos, not OSS projects.

- Villa outside: https://unsplash.com/photos/SRnulgSckqo
- Blue room inside: https://unsplash.com/photos/ThfqouCM2EI
- Interior painting: https://unsplash.com/photos/zJdHLa4yGZI
- Exterior painting: https://unsplash.com/photos/ddzrK5r1N6o
- Waterproofing: https://unsplash.com/photos/wBMof4BVMWA
- Wood and metal: https://unsplash.com/photos/UG5M4N0m7W0
- Paint supply: https://unsplash.com/photos/kerFMg52cUA
- Tools: https://unsplash.com/photos/DhmA2xsnQNc
- Homes: https://unsplash.com/photos/15cXFq_G5IU
- Business: https://unsplash.com/photos/04FfOI_aYy4
- Direct: https://unsplash.com/photos/rMVjOX8nm2U
- Bare wall: https://unsplash.com/photos/Ny7UDRl2LZY
- Putty: https://unsplash.com/photos/JH7bA8YaDD4
- Primer: https://unsplash.com/photos/tCm7ZKIt-yE
- Paint coat: https://unsplash.com/photos/hQ3WZnY3yZ0
