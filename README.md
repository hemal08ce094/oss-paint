# OSS

Website for OSS, a one stop solution for paint, painters and supplies. Plain HTML, CSS and JavaScript, no build step. Hosted on GitHub Pages.

- `index.html`, `style.css`: the page
- `service.html`, `js/service.js`: price comparison for each service (`service.html?s=interior`)
- `js/market.js`: the sample prices, their sources and the date they were read
- `js/cart.js`, `js/lead.js`: the cart and sending leads
- `js/mark.js`, `img/logo.svg`: the OSS mark, with a house as the middle S
- `js/state.js`: colours and the paintable parts of the house
- `js/house.js`, `js/objects.js`: the 3D house, the layered wall and the service objects (three.js)
- `js/app.js`: colour picker, calculator and quote form
- `js/motion.js`: scroll motion (GSAP, Lenis)
- `config.js`: where quote requests are sent
- `backend/`: the Google Sheets script and how to connect it

Run it locally with `python3 -m http.server 8000`, then open http://localhost:8000.

Never commit lead data. This repository is public.
